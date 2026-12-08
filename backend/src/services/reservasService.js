import { pool } from "../config/database.js";

import {
  criarNotificacaoInterna,
  notificarResponsaveis,
} from "./notificacoesInternasService.js";

// Valida data e hora no formato YYYY-MM-DDTHH:mm.
function dataHoraValida(valor) {
  if (typeof valor !== "string") return false;

  const partes = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor);

  if (!partes) return false;

  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const hora = Number(partes[4]);
  const minuto = Number(partes[5]);

  if (
    ano < 1 ||
    ano > 9999 ||
    mes < 1 ||
    mes > 12 ||
    hora > 23 ||
    minuto > 59
  ) {
    return false;
  }

  const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();

  return dia >= 1 && dia <= diasNoMes;
}

function dadosReservaValidos(dados) {
  if (!dados || typeof dados !== "object") {
    return false;
  }

  if (
    !Number.isSafeInteger(dados.espaco_id) ||
    dados.espaco_id <= 0 ||
    !Number.isSafeInteger(dados.participantes) ||
    dados.participantes <= 0 ||
    !dataHoraValida(dados.inicio) ||
    !dataHoraValida(dados.fim) ||
    !Array.isArray(dados.recursos) ||
    dados.recursos.length > 100
  ) {
    return false;
  }

  const ids = new Set();

  for (const item of dados.recursos) {
    if (
      !item ||
      !Number.isSafeInteger(item.id) ||
      item.id <= 0 ||
      !Number.isFinite(item.quantidade) ||
      item.quantidade <= 0 ||
      item.quantidade > 99999999999.999 ||
      Math.round(item.quantidade * 1000) / 1000 !== item.quantidade ||
      ids.has(item.id)
    ) {
      return false;
    }

    ids.add(item.id);
  }

  return true;
}

// Valida os dados da pessoa que não possui conta no sistema.
function dadosSolicitanteExternoValidos(dados) {
  if (!dados || typeof dados !== "object") {
    return false;
  }

  const nome = dados.nome?.trim();
  const telefone = dados.telefone?.trim();
  const email = dados.email?.trim() || null;
  const instituicao = dados.instituicao?.trim() || null;

  return (
    typeof nome === "string" &&
    nome.length >= 2 &&
    nome.length <= 200 &&
    typeof telefone === "string" &&
    telefone.length >= 8 &&
    telefone.length <= 30 &&
    (!email ||
      (email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) &&
    (!instituicao || instituicao.length <= 200)
  );
}

// Opções disponíveis no formulário de reserva.
export async function obterOpcoesReserva() {
  const [espacos, recursos, termos, recursosEspaco] = await Promise.all([
    pool.query(`
      SELECT
        id,
        nome,
        tipo,
        capacidade,
        descricao,
        buffer_minutos,
        ativo
      FROM sgec.espaco
      WHERE ativo = true
      ORDER BY nome
    `),

    pool.query(`
      SELECT
        id,
        nome,
        tipo,
        unidade,
        descricao
      FROM sgec.recurso
      WHERE ativo = true
      ORDER BY nome
    `),

    pool.query(`
      SELECT DISTINCT ON (espaco_id)
        id,
        espaco_id,
        versao,
        conteudo
      FROM sgec.termo_uso
      WHERE ativo = true
      ORDER BY espaco_id, versao DESC, id DESC
    `),

    // Recursos associados a cada sala.
    pool.query(`
      SELECT
        er.espaco_id,
        er.recurso_id,
        er.quantidade
      FROM sgec.espaco_recurso er
      JOIN sgec.espaco e
        ON e.id = er.espaco_id
      JOIN sgec.recurso r
        ON r.id = er.recurso_id
      WHERE e.ativo = true
        AND r.ativo = true
        AND er.quantidade > 0
      ORDER BY er.espaco_id, er.recurso_id
    `),
  ]);

  return {
    espacos: espacos.rows,
    recursos: recursos.rows,
    termos: termos.rows,
    recursos_espaco: recursosEspaco.rows,
  };
}

// Desfaz a transação e retorna um erro controlado.
async function falhar(client, codigo, mensagem) {
  await client.query("ROLLBACK");

  return {
    codigo,
    mensagem,
  };
}

// Confere se os recursos pertencem à sala e se há
// quantidade disponível no período solicitado.
async function validarRecursosReserva(client, espacoId, recursos, inicio, fim) {
  if (recursos.length === 0) {
    return null;
  }

  for (const item of recursos) {
    const { rows } = await client.query(
      `
      SELECT
        er.recurso_id,
        er.quantidade AS quantidade_total,
        r.nome AS recurso_nome,
        COALESCE(
          (
            SELECT SUM(rr.quantidade)
            FROM sgec.reserva_recurso rr
            JOIN sgec.reserva res
              ON res.id = rr.reserva_id
            WHERE rr.recurso_id = er.recurso_id
              AND res.espaco_id = er.espaco_id
              AND res.status IN (
                'PENDENTE',
                'APROVADA'
              )
              AND res.inicio < $4::timestamptz
              AND res.fim > $3::timestamptz
          ),
          0
        ) AS quantidade_reservada
      FROM sgec.espaco_recurso er
      JOIN sgec.recurso r
        ON r.id = er.recurso_id
      WHERE er.espaco_id = $1
        AND er.recurso_id = $2
        AND r.ativo = true
      `,
      [espacoId, item.id, inicio, fim],
    );

    const recurso = rows[0];

    if (!recurso) {
      return {
        codigo: 409,
        mensagem:
          `O recurso ${item.id} não está disponível ` +
          "para o espaço selecionado.",
      };
    }

    // Compara valores NUMERIC no PostgreSQL.
    const { rows: disponibilidade } = await client.query(
      `
      SELECT
        ($1::numeric - $2::numeric) >= $3::numeric
          AS suficiente
      `,
      [recurso.quantidade_total, recurso.quantidade_reservada, item.quantidade],
    );

    if (!disponibilidade[0].suficiente) {
      return {
        codigo: 409,
        mensagem:
          `Quantidade insuficiente do recurso ` +
          `"${recurso.recurso_nome}" nesta sala.`,
      };
    }
  }

  return null;
}

// Cria uma reserva com validações compartilhadas.
async function criarReservaInterna(
  dados,
  usuarioId,
  solicitanteExterno = null,
) {
  if (!dadosReservaValidos(dados)) {
    return {
      codigo: 400,
      mensagem: "Dados ou horários da reserva inválidos.",
    };
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Serializa as reservas da mesma sala.
    const { rows: espacos } = await client.query(
      `
      SELECT
        id,
        capacidade,
        buffer_minutos,
        ativo
      FROM sgec.espaco
      WHERE id = $1
      FOR UPDATE
      `,
      [dados.espaco_id],
    );

    const espaco = espacos[0];

    if (!espaco || !espaco.ativo) {
      return await falhar(client, 404, "Espaço inexistente ou inativo.");
    }

    if (dados.participantes > espaco.capacidade) {
      return await falhar(
        client,
        409,
        "Quantidade de participantes acima da capacidade do espaço.",
      );
    }

    // Interpreta os horários no fuso de São Paulo.
    const { rows: horarios } = await client.query(
      `
      SELECT
        (
          $1::timestamp
          AT TIME ZONE 'America/Sao_Paulo'
        ) AS inicio,

        (
          $2::timestamp
          AT TIME ZONE 'America/Sao_Paulo'
        ) AS fim,

        to_char(
          (
            $1::timestamp
            AT TIME ZONE 'America/Sao_Paulo'
          ) AT TIME ZONE 'America/Sao_Paulo',
          'YYYY-MM-DD"T"HH24:MI'
        ) AS inicio_local,

        to_char(
          (
            $2::timestamp
            AT TIME ZONE 'America/Sao_Paulo'
          ) AT TIME ZONE 'America/Sao_Paulo',
          'YYYY-MM-DD"T"HH24:MI'
        ) AS fim_local
      `,
      [dados.inicio, dados.fim],
    );

    const horario = horarios[0];

    if (
      horario.inicio_local !== dados.inicio ||
      horario.fim_local !== dados.fim
    ) {
      return await falhar(
        client,
        400,
        "Um dos horários informados não é válido no fuso de São Paulo.",
      );
    }

    const inicio = horario.inicio;
    const fim = horario.fim;

    const inicioMs = new Date(inicio).getTime();
    const fimMs = new Date(fim).getTime();

    if (!Number.isFinite(inicioMs) || !Number.isFinite(fimMs)) {
      return await falhar(
        client,
        400,
        "Não foi possível interpretar os horários da reserva.",
      );
    }

    if (inicioMs <= Date.now()) {
      return await falhar(
        client,
        400,
        "O início da reserva precisa ser um horário futuro.",
      );
    }

    if (fimMs <= inicioMs) {
      return await falhar(
        client,
        400,
        "O término da reserva precisa ser posterior ao início.",
      );
    }

    // Impede conflitos de horários, incluindo buffers.
    const { rows: conflitos } = await client.query(
      `
      SELECT id
      FROM sgec.reserva
      WHERE espaco_id = $1
        AND status IN ('APROVADA', 'PENDENTE')
        AND (
          inicio - make_interval(
            mins => buffer_minutos
          )
        ) < (
          $3::timestamptz
          + make_interval(mins => $4::int)
        )
        AND (
          fim + make_interval(
            mins => buffer_minutos
          )
        ) > (
          $2::timestamptz
          - make_interval(mins => $4::int)
        )
      LIMIT 1
      `,
      [dados.espaco_id, inicio, fim, espaco.buffer_minutos],
    );

    if (conflitos.length > 0) {
      return await falhar(
        client,
        409,
        "Já existe uma solicitação ou reserva neste horário.",
      );
    }

    // Valida os recursos antes de criar a reserva.
    const erroRecursos = await validarRecursosReserva(
      client,
      dados.espaco_id,
      dados.recursos,
      inicio,
      fim,
    );

    if (erroRecursos) {
      return await falhar(client, erroRecursos.codigo, erroRecursos.mensagem);
    }

    // Verifica o termo de uso vigente.
    const { rows: termos } = await client.query(
      `
      SELECT id
      FROM sgec.termo_uso
      WHERE espaco_id = $1
        AND ativo = true
      ORDER BY versao DESC, id DESC
      LIMIT 1
      `,
      [dados.espaco_id],
    );

    const termo = termos[0];

    if (
      termo &&
      (!dados.aceitou_termo || String(dados.termo_uso_id) !== String(termo.id))
    ) {
      return await falhar(
        client,
        400,
        "É necessário aceitar a versão atual do termo de uso.",
      );
    }

    // Cadastra a pessoa externa, quando necessário.
    let solicitanteExternoId = null;

    if (solicitanteExterno) {
      const { rows: solicitantes } = await client.query(
        `
        INSERT INTO sgec.solicitante_externo (
          nome,
          telefone,
          email,
          instituicao,
          criado_por
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
        `,
        [
          solicitanteExterno.nome,
          solicitanteExterno.telefone,
          solicitanteExterno.email,
          solicitanteExterno.instituicao,
          usuarioId,
        ],
      );

      solicitanteExternoId = solicitantes[0].id;
    }

    // Registra a reserva como pendente.
    const { rows: reservas } = await client.query(
      `
      INSERT INTO sgec.reserva (
        criado_por,
        atualizado_por,
        espaco_id,
        solicitante_id,
        solicitante_externo_id,
        inicio,
        fim,
        participantes,
        observacoes,
        status,
        buffer_minutos,
        termo_uso_id,
        termo_aceito_em
      )
      VALUES (
        $1, $1, $2, $3, $4, $5, $6, $7, $8,
        'PENDENTE', $9, $10,
        CASE
          WHEN $10::bigint IS NULL THEN NULL
          ELSE NOW()
        END
      )
      RETURNING
        id,
        status,
        inicio,
        fim
      `,
      [
        usuarioId,
        dados.espaco_id,
        solicitanteExterno ? null : usuarioId,
        solicitanteExternoId,
        inicio,
        fim,
        dados.participantes,
        dados.observacoes || null,
        espaco.buffer_minutos,
        termo?.id ?? null,
      ],
    );

    const reserva = reservas[0];

    // Associa os recursos validados à reserva.
    for (const item of dados.recursos) {
      await client.query(
        `
        INSERT INTO sgec.reserva_recurso (
          criado_por,
          atualizado_por,
          reserva_id,
          recurso_id,
          quantidade
        )
        VALUES ($1, $1, $2, $3, $4)
        `,
        [usuarioId, reserva.id, item.id, item.quantidade],
      );
    }

    // Notifica administradores e gestores.
    await notificarResponsaveis(
      {
        reservaId: reserva.id,
        titulo: "Nova solicitação de reserva",
        mensagem: `A reserva #${reserva.id} está aguardando aprovação.`,
        tipo: "INFO",
        excluirUsuarioId: usuarioId,
      },
      client,
    );

    // Confirma reserva, recursos e notificações.
    await client.query("COMMIT");

    return {
      reserva,
    };
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

// Criação normal: mantém o comportamento atual.
export async function criarReserva(dados, usuarioId) {
  return criarReservaInterna(dados, usuarioId);
}

// Criação exclusiva para reservas feitas pela Recepção.
export async function criarReservaRecepcao(
  dados,
  usuarioId,
  solicitanteExterno,
) {
  if (!dadosSolicitanteExternoValidos(solicitanteExterno)) {
    return {
      codigo: 400,
      mensagem: "Os dados da pessoa solicitante são inválidos.",
    };
  }

  return criarReservaInterna(dados, usuarioId, {
    nome: solicitanteExterno.nome.trim(),
    telefone: solicitanteExterno.telefone.trim(),
    email: solicitanteExterno.email?.trim() || null,
    instituicao: solicitanteExterno.instituicao?.trim() || null,
  });
}

// Lista os agendamentos do usuário autenticado.
export async function listarMinhasReservas(usuarioId, perfil) {
  const { rows } = await pool.query(
    `
    SELECT
      r.id,
      r.inicio,
      r.fim,
      r.participantes,
      r.observacoes,
      r.status,
      r.justificativa,
      e.nome AS espaco,
      e.tipo AS tipo_espaco,
      se.nome AS solicitante_externo,
      se.telefone AS telefone_solicitante_externo,
      se.instituicao AS instituicao_solicitante_externo
    FROM sgec.reserva r
    JOIN sgec.espaco e
      ON e.id = r.espaco_id
    LEFT JOIN sgec.solicitante_externo se
      ON se.id = r.solicitante_externo_id
    WHERE
      r.solicitante_id = $1
      OR (
        $2 = 'RECEPCAO'
        AND r.solicitante_externo_id IS NOT NULL
        AND r.criado_por = $1
      )
    ORDER BY r.inicio DESC, r.id DESC
    `,
    [usuarioId, perfil],
  );

  return rows;
}

// Cancela uma reserva futura do próprio usuário
// ou uma reserva externa cadastrada pela Recepção.
export async function cancelarMinhaReserva(
  reservaId,
  usuarioId,
  justificativa,
  perfil,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows: reservas } = await client.query(
      `
      SELECT
        id,
        espaco_id,
        status,
        inicio
      FROM sgec.reserva
      WHERE id = $1
        AND (
          solicitante_id = $2
          OR (
            $3 = 'RECEPCAO'
            AND solicitante_externo_id IS NOT NULL
            AND criado_por = $2
          )
        )
      `,
      [reservaId, usuarioId, perfil],
    );

    const reserva = reservas[0];

    if (!reserva) {
      return await falhar(
        client,
        404,
        "Reserva não encontrada entre seus agendamentos.",
      );
    }

    // Usa o mesmo bloqueio de espaço da criação.
    await client.query(
      `
      SELECT id
      FROM sgec.espaco
      WHERE id = $1
      FOR UPDATE
      `,
      [reserva.espaco_id],
    );

    const { rows: atualizadas } = await client.query(
      `
      UPDATE sgec.reserva
      SET
        status = 'CANCELADA',
        justificativa = $3,
        decidido_por = $2,
        decidido_em = NOW(),
        atualizado_por = $2,
        atualizado_em = NOW()
      WHERE id = $1
        AND (
          solicitante_id = $2
          OR (
            $4 = 'RECEPCAO'
            AND solicitante_externo_id IS NOT NULL
            AND criado_por = $2
          )
        )
        AND status IN ('PENDENTE', 'APROVADA')
        AND inicio > NOW()
      RETURNING
        id,
        status,
        inicio
      `,
      [reservaId, usuarioId, justificativa, perfil],
    );

    if (!atualizadas.length) {
      return await falhar(
        client,
        409,
        "Esta reserva não pode ser cancelada porque já começou ou não está mais pendente/aprovada.",
      );
    }

    await notificarResponsaveis(
      {
        reservaId,
        titulo: "Reserva cancelada",
        mensagem:
          `A reserva #${reservaId} ` + "foi cancelada pelo solicitante.",
        tipo: "ALERTA",
        excluirUsuarioId: usuarioId,
      },
      client,
    );

    await criarNotificacaoInterna(
      {
        usuarioId,
        reservaId,
        titulo: "Cancelamento confirmado",
        mensagem: `A reserva #${reservaId} foi cancelada com sucesso.`,
        tipo: "INFO",
      },
      client,
    );

    await client.query("COMMIT");

    return {
      reserva: atualizadas[0],
    };
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}
