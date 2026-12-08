import { pool } from "../config/database.js";
import { criarNotificacaoInterna } from "./notificacoesInternasService.js";

export async function listarAprovacoesPendentes() {
  const { rows } = await pool.query(`
    SELECT
      r.id,
      r.espaco_id,
      r.solicitante_id,
      r.solicitante_externo_id,
      r.inicio,
      r.fim,
      r.participantes,
      r.observacoes,
      r.status,
      r.criado_em,
      r.buffer_minutos,
      e.nome AS espaco,
      e.tipo AS tipo_espaco,
      e.capacidade,
      e.ativo AS espaco_ativo,
      COALESCE(u.nome, se.nome) AS solicitante
    FROM sgec.reserva r
    JOIN sgec.espaco e ON e.id = r.espaco_id
    LEFT JOIN sgec.usuario u ON u.id = r.solicitante_id
    LEFT JOIN sgec.solicitante_externo se
      ON se.id = r.solicitante_externo_id
    WHERE r.status = 'PENDENTE'
    ORDER BY r.criado_em DESC, r.id DESC
  `);

  return rows;
}

async function falhar(client, codigo, mensagem) {
  await client.query("ROLLBACK");

  return {
    codigo,
    mensagem,
  };
}

export async function decidirReserva(
  reservaId,
  operadorId,
  perfilOperador,
  decisao,
  justificativa,
) {
  // Valida os identificadores.
  if (
    !Number.isSafeInteger(Number(reservaId)) ||
    Number(reservaId) <= 0 ||
    !Number.isSafeInteger(Number(operadorId)) ||
    Number(operadorId) <= 0
  ) {
    return {
      codigo: 400,
      mensagem: "Identificador da reserva ou operador inválido.",
    };
  }

  // Impede decisões diferentes das previstas.
  if (!["APROVADA", "RECUSADA"].includes(decisao)) {
    return {
      codigo: 400,
      mensagem: "Decisão inválida.",
    };
  }

  const justificativaFinal =
    typeof justificativa === "string" ? justificativa.trim() : "";

  if (justificativaFinal.length > 500) {
    return {
      codigo: 400,
      mensagem: "A justificativa deve ter até 500 caracteres.",
    };
  }

  if (decisao === "RECUSADA" && justificativaFinal.length < 3) {
    return {
      codigo: 400,
      mensagem: "Informe uma justificativa para recusar a reserva.",
    };
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Primeiro identifica o espaço da reserva.
    const consulta = await client.query(
      `SELECT espaco_id
       FROM sgec.reserva
       WHERE id = $1`,
      [reservaId],
    );

    if (!consulta.rows.length) {
      return await falhar(client, 404, "Reserva não encontrada.");
    }

    const espacoId = consulta.rows[0].espaco_id;

    // Mantém a mesma ordem de bloqueio usada na criação:
    // primeiro espaço, depois reserva.
    const espacoConsulta = await client.query(
      `SELECT id, ativo, capacidade
       FROM sgec.espaco
       WHERE id = $1
       FOR UPDATE`,
      [espacoId],
    );

    if (!espacoConsulta.rows.length) {
      return await falhar(client, 404, "Espaço não encontrado.");
    }

    const espaco = espacoConsulta.rows[0];

    const { rows } = await client.query(
      `SELECT
         id,
         espaco_id,
         solicitante_id,
         inicio,
         fim,
         participantes,
         buffer_minutos,
         status
       FROM sgec.reserva
       WHERE id = $1
       FOR UPDATE`,
      [reservaId],
    );

    const reserva = rows[0];

    if (!reserva) {
      return await falhar(client, 404, "Reserva não encontrada.");
    }

    // Impede que o GESTOR analise a própria reserva.
    if (
      perfilOperador === "GESTOR" &&
      String(reserva.solicitante_id) === String(operadorId)
    ) {
      return await falhar(
        client,
        403,
        "Você não pode aprovar ou recusar sua própria reserva.",
      );
    }

    if (reserva.status !== "PENDENTE") {
      return await falhar(client, 409, "Esta reserva já foi analisada.");
    }

    if (decisao === "APROVADA") {
      if (!espaco.ativo) {
        return await falhar(
          client,
          409,
          "Não é possível aprovar reserva de espaço inativo.",
        );
      }

      if (reserva.participantes > espaco.capacidade) {
        return await falhar(
          client,
          409,
          "A reserva excede a capacidade do espaço.",
        );
      }

      // Impede aprovar uma reserva que já começou.
      if (new Date(reserva.inicio).getTime() <= Date.now()) {
        return await falhar(
          client,
          409,
          "Não é possível aprovar uma reserva cujo início já passou.",
        );
      }

      // Verifica conflitos incluindo buffers.
      const conflito = await client.query(
        `SELECT id
         FROM sgec.reserva
         WHERE espaco_id = $1
           AND id <> $2
           AND status = 'APROVADA'
           AND (
             inicio - buffer_minutos * INTERVAL '1 minute'
           ) < (
             $4::timestamptz
             + $5::int * INTERVAL '1 minute'
           )
           AND (
             fim + buffer_minutos * INTERVAL '1 minute'
           ) > (
             $3::timestamptz
             - $5::int * INTERVAL '1 minute'
           )
         LIMIT 1`,
        [
          reserva.espaco_id,
          reserva.id,
          reserva.inicio,
          reserva.fim,
          reserva.buffer_minutos,
        ],
      );

      if (conflito.rows.length > 0) {
        return await falhar(
          client,
          409,
          "Já existe uma reserva aprovada em horário conflitante.",
        );
      }
    }

    const atualizacao = await client.query(
      `UPDATE sgec.reserva
       SET
         status = $2,
         justificativa = $3,
         decidido_por = $4,
         decidido_em = NOW(),
         atualizado_por = $4,
         atualizado_em = NOW()
       WHERE id = $1
         AND status = 'PENDENTE'
       RETURNING
         id,
         espaco_id,
         status,
         justificativa,
         decidido_por,
         decidido_em`,
      [reservaId, decisao, justificativaFinal || null, operadorId],
    );

    if (!atualizacao.rows.length) {
      return await falhar(client, 409, "Esta reserva já foi analisada.");
    }

    // Envia notificação somente se o solicitante possuir conta interna.
    if (reserva.solicitante_id !== null) {
      const aprovada = decisao === "APROVADA";

      await criarNotificacaoInterna(
        {
          usuarioId: reserva.solicitante_id,
          reservaId: reserva.id,
          titulo: aprovada ? "Reserva aprovada" : "Reserva recusada",
          mensagem: aprovada
            ? `Sua reserva #${reserva.id} foi aprovada.`
            : `Sua reserva #${reserva.id} foi recusada.${
                justificativaFinal
                  ? ` Justificativa: ${justificativaFinal}`
                  : ""
              }`,
          tipo: aprovada ? "SUCESSO" : "ALERTA",
        },
        client,
      );
    }

    await client.query("COMMIT");

    return {
      reserva: atualizacao.rows[0],
    };
  } catch (erro) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackErro) {
      console.error("Erro ao desfazer decisão da reserva:", rollbackErro);
    }

    throw erro;
  } finally {
    client.release();
  }
}
