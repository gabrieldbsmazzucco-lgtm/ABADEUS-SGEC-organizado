import { pool } from "../config/database.js";

// Lista reservas aprovadas e canceladas para a Recepção.
export async function listarReservasRecepcao() {
  const { rows } = await pool.query(`
    SELECT
      r.id,
      r.inicio,
      r.fim,
      r.participantes,
      r.status,
      r.justificativa,
      r.decidido_em,

      e.nome AS espaco,
      COALESCE(u.nome, se.nome) AS solicitante,

      c.entrada_em,
      c.saida_em,

      ue.nome AS registrado_por,
      us.nome AS saida_registrada_por,

      o.tipo AS ocorrencia_tipo,
      o.justificativa AS ocorrencia_justificativa,

      ud.nome AS decidido_por_nome

    FROM sgec.reserva r

    JOIN sgec.espaco e
      ON e.id = r.espaco_id

    LEFT JOIN sgec.usuario u
      ON u.id = r.solicitante_id

    LEFT JOIN sgec.solicitante_externo se
      ON se.id = r.solicitante_externo_id

    LEFT JOIN sgec.reserva_checkin c
      ON c.reserva_id = r.id

    LEFT JOIN sgec.usuario ue
      ON ue.id = c.entrada_por

    LEFT JOIN sgec.usuario us
      ON us.id = c.saida_por

    LEFT JOIN sgec.reserva_ocorrencia o
      ON o.reserva_id = r.id

    LEFT JOIN sgec.usuario ud
      ON ud.id = r.decidido_por

    WHERE (
      (
        r.status = 'APROVADA'
        AND (
          (
            (r.inicio AT TIME ZONE 'America/Sao_Paulo')::date =
            (NOW() AT TIME ZONE 'America/Sao_Paulo')::date
          )
          OR (
            r.inicio > NOW()
            AND r.inicio <= NOW() + INTERVAL '7 days'
          )
          OR (
            c.entrada_em IS NOT NULL
            AND c.saida_em IS NULL
          )
          OR (
            r.fim < NOW()
            AND r.fim >= NOW() - INTERVAL '30 days'
            AND c.entrada_em IS NULL
          )
        )
      )

      OR (
        r.status = 'CANCELADA'
        AND r.decidido_em >= NOW() - INTERVAL '30 days'
      )
    )

    ORDER BY r.inicio DESC, r.id DESC
  `);

  return rows;
}

// Desfaz a transação quando alguma regra não é atendida.
async function encerrarFalha(client, codigo, mensagem) {
  await client.query("ROLLBACK");
  return { codigo, mensagem };
}

// Registra a entrada de uma pessoa em uma reserva aprovada.
export async function registrarEntrada(reservaId, operadorId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `SELECT id, status, inicio, fim
       FROM sgec.reserva
       WHERE id = $1
       FOR UPDATE`,
      [reservaId],
    );

    const reserva = rows[0];

    if (!reserva) {
      return await encerrarFalha(client, 404, "Reserva não encontrada.");
    }

    if (reserva.status !== "APROVADA") {
      return await encerrarFalha(
        client,
        409,
        "Somente reservas aprovadas permitem check-in.",
      );
    }

    const agora = Date.now();

    if (
      agora < new Date(reserva.inicio).getTime() - 30 * 60 * 1000 ||
      agora > new Date(reserva.fim).getTime()
    ) {
      return await encerrarFalha(
        client,
        409,
        "Check-in permitido de 30 minutos antes do início até o término da reserva.",
      );
    }

    const insercao = await client.query(
      `INSERT INTO sgec.reserva_checkin
         (reserva_id, entrada_por)
       VALUES ($1, $2)
       ON CONFLICT (reserva_id) DO NOTHING
       RETURNING id, reserva_id, entrada_em, saida_em`,
      [reservaId, operadorId],
    );

    if (!insercao.rows[0]) {
      return await encerrarFalha(
        client,
        409,
        "Esta reserva já teve check-in registrado.",
      );
    }

    await client.query("COMMIT");

    return { registro: insercao.rows[0] };
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

// Registra a saída de uma reserva que já teve check-in.
export async function registrarSaida(reservaId, operadorId) {
  const { rows } = await pool.query(
    `UPDATE sgec.reserva_checkin
     SET saida_em = NOW(),
         saida_por = $2
     WHERE reserva_id = $1
       AND saida_em IS NULL
     RETURNING id, reserva_id, entrada_em, saida_em`,
    [reservaId, operadorId],
  );

  if (!rows[0]) {
    return {
      codigo: 409,
      mensagem: "Check-in inexistente ou check-out já realizado.",
    };
  }

  return { registro: rows[0] };
}

// Registra ausência após o término de uma reserva sem check-in.
export async function registrarNaoComparecimento(
  reservaId,
  operadorId,
  justificativa,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `SELECT
         r.id,
         r.status,
         r.fim,
         c.entrada_em
       FROM sgec.reserva r
       LEFT JOIN sgec.reserva_checkin c
         ON c.reserva_id = r.id
       WHERE r.id = $1
       FOR UPDATE OF r`,
      [reservaId],
    );

    const reserva = rows[0];

    if (!reserva) {
      return await encerrarFalha(client, 404, "Reserva não encontrada.");
    }

    if (reserva.status !== "APROVADA") {
      return await encerrarFalha(
        client,
        409,
        "Somente reservas aprovadas permitem registrar ausência.",
      );
    }

    if (new Date(reserva.fim).getTime() >= Date.now()) {
      return await encerrarFalha(
        client,
        409,
        "Aguarde o término da reserva para registrar ausência.",
      );
    }

    if (reserva.entrada_em) {
      return await encerrarFalha(client, 409, "Esta reserva já teve check-in.");
    }

    const { rows: registros } = await client.query(
      `INSERT INTO sgec.reserva_ocorrencia
         (reserva_id, tipo, justificativa, registrado_por)
       VALUES ($1, 'NAO_COMPARECEU', $2, $3)
       ON CONFLICT (reserva_id) DO NOTHING
       RETURNING id, reserva_id, tipo`,
      [reservaId, justificativa, operadorId],
    );

    if (!registros.length) {
      return await encerrarFalha(
        client,
        409,
        "Ausência já registrada para esta reserva.",
      );
    }

    await client.query("COMMIT");

    return { registro: registros[0] };
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

// Permite à Recepção cancelar reservas futuras mediante justificativa.
export async function cancelarPelaRecepcao(
  reservaId,
  operadorId,
  justificativa,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows: identificacao } = await client.query(
      `SELECT espaco_id
       FROM sgec.reserva
       WHERE id = $1`,
      [reservaId],
    );

    if (!identificacao.length) {
      return await encerrarFalha(client, 404, "Reserva não encontrada.");
    }

    // Bloqueia o espaço para sincronizar com outras operações.
    await client.query(
      `SELECT id
       FROM sgec.espaco
       WHERE id = $1
       FOR UPDATE`,
      [identificacao[0].espaco_id],
    );

    const { rows: atualizadas } = await client.query(
      `UPDATE sgec.reserva r
       SET status = 'CANCELADA',
           justificativa = $3,
           decidido_por = $2,
           decidido_em = NOW(),
           atualizado_por = $2,
           atualizado_em = NOW()
       WHERE r.id = $1
         AND r.status IN ('PENDENTE', 'APROVADA')
         AND r.inicio > NOW()
         AND NOT EXISTS (
           SELECT 1
           FROM sgec.reserva_checkin c
           WHERE c.reserva_id = r.id
             AND c.entrada_em IS NOT NULL
         )
       RETURNING r.id, r.status`,
      [reservaId, operadorId, justificativa],
    );

    if (!atualizadas.length) {
      return await encerrarFalha(
        client,
        409,
        "Só é possível cancelar reservas futuras, pendentes ou aprovadas, sem check-in.",
      );
    }

    await client.query("COMMIT");

    return { reserva: atualizadas[0] };
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}
