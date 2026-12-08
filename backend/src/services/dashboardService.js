import { pool } from "../config/database.js";

export async function obterResumoDashboard() {
  const {
    rows: [resumo],
  } = await pool.query(`
    WITH horario AS (
      SELECT
        (date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo')
          AT TIME ZONE 'America/Sao_Paulo') AS inicio_dia,
        ((date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo') + interval '1 day')
          AT TIME ZONE 'America/Sao_Paulo') AS fim_dia
    ),
    espacos AS (
      SELECT COUNT(*)::int AS ativos
      FROM sgec.espaco
      WHERE ativo = true
    ),
    reservas AS (
      SELECT
        COUNT(*) FILTER (WHERE r.status = 'PENDENTE')::int AS pendentes,
        COUNT(*) FILTER (
          WHERE r.status = 'APROVADA'
            AND r.inicio < h.fim_dia
            AND r.fim > h.inicio_dia
        )::int AS reservas_hoje
      FROM sgec.reserva r
      CROSS JOIN horario h
    ),
    ocupacao AS (
      SELECT COUNT(DISTINCT r.espaco_id)::int AS em_uso
      FROM sgec.reserva_checkin c
      JOIN sgec.reserva r ON r.id = c.reserva_id
      JOIN sgec.espaco e ON e.id = r.espaco_id
      WHERE r.status = 'APROVADA'
        AND e.ativo = true
        AND c.entrada_em IS NOT NULL
        AND c.saida_em IS NULL
    )
    SELECT
      e.ativos AS espacos_ativos,
      r.reservas_hoje,
      r.pendentes AS aguardando_aprovacao,
      o.em_uso AS espacos_em_uso,
      GREATEST(e.ativos - o.em_uso, 0)::int AS espacos_disponiveis,
      CASE WHEN e.ativos > 0
        THEN ROUND(100.0 * o.em_uso / e.ativos, 1)
        ELSE 0
      END::float AS taxa_ocupacao
    FROM espacos e CROSS JOIN reservas r CROSS JOIN ocupacao o
  `);

  const { rows: pendentes } = await pool.query(`
    SELECT r.id, r.inicio, r.fim, r.status,
           r.participantes, e.id AS espaco_id, e.nome AS espaco,
           COALESCE(u.nome, se.nome) AS solicitante
    FROM sgec.reserva r
    JOIN sgec.espaco e ON e.id = r.espaco_id
    LEFT JOIN sgec.usuario u ON u.id = r.solicitante_id
    LEFT JOIN sgec.solicitante_externo se
      ON se.id = r.solicitante_externo_id
    WHERE r.status = 'PENDENTE'
    ORDER BY r.criado_em ASC, r.id ASC
    LIMIT 20
  `);

  const { rows: agendaHoje } = await pool.query(`
    WITH horario AS (
      SELECT
        (date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo')
          AT TIME ZONE 'America/Sao_Paulo') AS inicio_dia,
        ((date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo') + interval '1 day')
          AT TIME ZONE 'America/Sao_Paulo') AS fim_dia
    )
    SELECT r.id, r.inicio, r.fim, r.status,
           r.participantes, e.id AS espaco_id, e.nome AS espaco,
           COALESCE(u.nome, se.nome) AS solicitante
    FROM sgec.reserva r
    JOIN sgec.espaco e ON e.id = r.espaco_id
    LEFT JOIN sgec.usuario u ON u.id = r.solicitante_id
    LEFT JOIN sgec.solicitante_externo se
      ON se.id = r.solicitante_externo_id
    CROSS JOIN horario h
    WHERE r.status = 'APROVADA'
      AND r.inicio < h.fim_dia
      AND r.fim > h.inicio_dia
    ORDER BY r.inicio ASC, r.id ASC
    LIMIT 100
  `);

  return {
    indicadores: resumo,
    reservas_pendentes: pendentes,
    agenda_hoje: agendaHoje,
    fuso_horario: "America/Sao_Paulo",
    atualizado_em: new Date().toISOString(),
  };
}
