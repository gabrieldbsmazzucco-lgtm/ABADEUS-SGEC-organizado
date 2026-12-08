import { pool } from "../config/database.js";

export async function consultarAgenda(
  inicio,
  fim,
  espacoId = null,
  perfil = "SOLICITANTE",
) {
  const parametros = [inicio, fim, espacoId];

  const [espacos, reservas] = await Promise.all([
    pool.query(`
      SELECT
        id,
        nome,
        tipo,
        capacidade,
        buffer_minutos,
        fuso_horario
      FROM sgec.espaco
      WHERE ativo = true
      ORDER BY nome
    `),

    pool.query(
      `
      WITH periodo AS (
        SELECT
          ($1::date::timestamp
            AT TIME ZONE 'America/Sao_Paulo') AS comeco,
          (($2::date + 1)::timestamp
            AT TIME ZONE 'America/Sao_Paulo') AS termino
      )

      SELECT
        r.id,
        r.espaco_id,
        e.nome AS espaco,
        r.inicio,
        r.fim,
        r.status,
        r.participantes,
        r.buffer_minutos,
        COALESCE(u.nome, se.nome) AS solicitante

      FROM sgec.reserva r

      JOIN sgec.espaco e
        ON e.id = r.espaco_id

      LEFT JOIN sgec.usuario u
        ON u.id = r.solicitante_id

      LEFT JOIN sgec.solicitante_externo se
        ON se.id = r.solicitante_externo_id

      CROSS JOIN periodo p

      WHERE e.ativo = true
        AND ($3::bigint IS NULL OR e.id = $3::bigint)
        AND r.status IN ('APROVADA', 'PENDENTE')
        AND r.inicio < p.termino
        AND r.fim > p.comeco

      ORDER BY r.inicio, r.id
      `,
      parametros,
    ),
  ]);

  const administrativo = perfil === "ADMIN" || perfil === "GESTOR";

  return {
    periodo: { inicio, fim },
    espacos: espacos.rows,

    reservas: reservas.rows
      .filter((r) => administrativo || r.status === "APROVADA")
      .map((r) =>
        administrativo
          ? r
          : {
              espaco_id: r.espaco_id,
              inicio: r.inicio,
              fim: r.fim,
              status: r.status,
              buffer_minutos: r.buffer_minutos,
            },
      ),

    fuso_horario: "America/Sao_Paulo",
  };
}
