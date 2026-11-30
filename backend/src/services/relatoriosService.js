import { pool } from "../config/database.js";

export async function obterRelatorioUtilizacao(inicio, fim, espacoId = null) {
  const parametros = [inicio, fim, espacoId];

  const base = `
    WITH limites AS (
      SELECT
        ($1::date::timestamp AT TIME ZONE 'America/Sao_Paulo') AS inicio,
        (($2::date + 1)::timestamp AT TIME ZONE 'America/Sao_Paulo') AS fim
    ),
    selecionados AS (
      SELECT id, nome, tipo
      FROM sgec.espaco
      WHERE ativo = true
        AND ($3::bigint IS NULL OR id = $3::bigint)
    ),
    reservas_periodo AS (
      SELECT
        r.*,
        e.nome AS espaco_nome,
        e.tipo AS espaco_tipo,
        GREATEST(r.inicio, l.inicio) AS inicio_recorte,
        LEAST(r.fim, l.fim) AS fim_recorte
      FROM sgec.reserva r
      JOIN selecionados e ON e.id = r.espaco_id
      CROSS JOIN limites l
      WHERE r.inicio < l.fim
        AND r.fim > l.inicio
    )
  `;

  const [resumo, tipos, ranking, diario, espacos] = await Promise.all([
    // Indicadores gerais
    pool.query(
      `${base}
        SELECT
          (SELECT COUNT(*)::int FROM selecionados)
            AS espacos_ativos,

          (SELECT COUNT(*)::int
           FROM sgec.usuario
           WHERE ativo = true)
            AS usuarios_ativos,

          COUNT(*)::int AS total_reservas,

          COUNT(*) FILTER (
            WHERE status = 'APROVADA'
          )::int AS reservas_aprovadas,

          COALESCE(
            ROUND(
              (
                SUM(
                  EXTRACT(
                    EPOCH FROM (fim_recorte - inicio_recorte)
                  )
                ) FILTER (
                  WHERE status = 'APROVADA'
                )
              )::numeric / 3600,
              2
            ),
            0
          )::float AS horas_reservadas

        FROM reservas_periodo`,
      parametros,
    ),

    // Distribuição por tipo de espaço
    pool.query(
      `${base}
        SELECT
          e.tipo,
          COUNT(r.id)::int AS quantidade
        FROM selecionados e
        LEFT JOIN reservas_periodo r
          ON r.espaco_id = e.id
          AND r.status = 'APROVADA'
        GROUP BY e.tipo
        ORDER BY e.tipo`,
      parametros,
    ),

    // Ranking dos espaços mais utilizados
    pool.query(
      `${base}
        SELECT
          e.id,
          e.nome,
          e.tipo,

          COUNT(r.id)::int AS reservas,

          COALESCE(
            ROUND(
              SUM(
                EXTRACT(
                  EPOCH FROM (
                    r.fim_recorte - r.inicio_recorte
                  )
                )
              )::numeric / 3600,
              2
            ),
            0
          )::float AS horas

        FROM selecionados e
        LEFT JOIN reservas_periodo r
          ON r.espaco_id = e.id
          AND r.status = 'APROVADA'

        GROUP BY e.id, e.nome, e.tipo
        ORDER BY reservas DESC, horas DESC, e.nome ASC`,
      parametros,
    ),

    // Gráfico de ocupação diária - FILTER corrigido
    pool.query(
      `${base},
        dias AS (
          SELECT
            d::date AS dia,
            (d::timestamp AT TIME ZONE 'America/Sao_Paulo')
              AS inicio_dia,
            ((d::date + 1)::timestamp
              AT TIME ZONE 'America/Sao_Paulo')
              AS fim_dia
          FROM generate_series(
            $1::date,
            $2::date,
            interval '1 day'
          ) AS d
        )

        SELECT
          to_char(d.dia, 'YYYY-MM-DD') AS data,

          COALESCE(
            ROUND(
              (
                SUM(
                  EXTRACT(
                    EPOCH FROM (
                      LEAST(r.fim, d.fim_dia) -
                      GREATEST(r.inicio, d.inicio_dia)
                    )
                  )
                ) FILTER (
                  WHERE r.id IS NOT NULL
                )
              )::numeric / 3600,
              2
            ),
            0
          )::float AS horas

        FROM dias d
        LEFT JOIN reservas_periodo r
          ON r.status = 'APROVADA'
          AND r.inicio < d.fim_dia
          AND r.fim > d.inicio_dia

        GROUP BY d.dia
        ORDER BY d.dia`,
      parametros,
    ),

    // Lista de espaços para o filtro do frontend
    pool.query(`
        SELECT id, nome, tipo
        FROM sgec.espaco
        WHERE ativo = true
        ORDER BY nome
      `),
  ]);

  const indicadores = resumo.rows[0];

  const dias = diario.rows.length;

  // Capacidade teórica: 24 horas por espaço por dia
  const capacidade = indicadores.espacos_ativos * dias * 24;

  const taxa = capacidade
    ? Math.min(100, (100 * indicadores.horas_reservadas) / capacidade)
    : 0;

  function porcentagem(horas, capacidadeHoras) {
    return capacidadeHoras > 0
      ? Math.min(100, Math.round((1000 * horas) / capacidadeHoras) / 10)
      : 0;
  }

  return {
    periodo: {
      inicio,
      fim,
    },

    criterio:
      "Horas de reservas aprovadas / (espaços ativos × 24 horas × dias)",

    indicadores: {
      ...indicadores,
      taxa_ocupacao: Math.round(taxa * 10) / 10,
    },

    tipos: tipos.rows,

    ranking: ranking.rows.map((espaco) => ({
      ...espaco,
      ocupacao: porcentagem(espaco.horas, dias * 24),
    })),

    diario: diario.rows.map((dia) => ({
      ...dia,
      ocupacao: porcentagem(dia.horas, indicadores.espacos_ativos * 24),
    })),

    espacos: espacos.rows,
  };
}
