import { pool } from "../config/database.js";

const campos = `
  id, nome, tipo, capacidade, descricao,
  fuso_horario, buffer_minutos, ativo,
  criado_em, atualizado_em, criado_por, atualizado_por
`;

// Lista os equipamentos associados a uma sala.
async function listarRecursosDoEspaco(client, espacoId) {
  const { rows } = await client.query(
    `
    SELECT
      r.id,
      r.nome,
      r.unidade,
      er.quantidade
    FROM sgec.espaco_recurso er
    JOIN sgec.recurso r
      ON r.id = er.recurso_id
    WHERE er.espaco_id = $1
    ORDER BY r.nome
    `,
    [espacoId],
  );

  return rows;
}

// Cadastra equipamentos novos, reutiliza os existentes
// e atualiza os vínculos de equipamentos com a sala.
async function sincronizarRecursos(client, espacoId, recursos, usuarioId) {
  // Impede a criação simultânea de equipamentos duplicados.
  await client.query("SELECT pg_advisory_xact_lock(982341)");

  const ids = [];

  for (const item of recursos) {
    const { rows: existentes } = await client.query(
      `
      SELECT id
      FROM sgec.recurso
      WHERE lower(trim(nome)) = lower($1)
        AND upper(unidade) = upper($2)
      ORDER BY id
      LIMIT 1
      `,
      [item.nome, item.unidade],
    );

    let id = existentes[0]?.id;

    if (!id) {
      const { rows } = await client.query(
        `
        INSERT INTO sgec.recurso (
          nome,
          tipo,
          unidade,
          ativo,
          criado_por,
          atualizado_por
        )
        VALUES ($1, 'EQUIPAMENTO', $2, true, $3, $3)
        RETURNING id
        `,
        [item.nome, item.unidade, usuarioId],
      );

      id = rows[0].id;
    } else {
      await client.query(
        `
        UPDATE sgec.recurso
        SET
          ativo = true,
          atualizado_por = $2,
          atualizado_em = clock_timestamp()
        WHERE id = $1
        `,
        [id, usuarioId],
      );
    }

    ids.push(id);

    // Impede reduzir a quantidade abaixo da já reservada.
    const { rows: comprometidos } = await client.query(
      `
      SELECT COALESCE(MAX(rr.quantidade), 0) AS quantidade
      FROM sgec.reserva_recurso rr
      JOIN sgec.reserva res
        ON res.id = rr.reserva_id
      WHERE res.espaco_id = $1
        AND rr.recurso_id = $2
        AND res.status IN ('PENDENTE', 'APROVADA')
        AND res.fim > NOW()
      `,
      [espacoId, id],
    );

    if (Number(comprometidos[0].quantidade) > item.quantidade) {
      const erro = new Error(
        `Quantidade de ${item.nome} inferior à já comprometida em reservas futuras.`,
      );

      erro.statusCode = 409;
      throw erro;
    }

    // Associa o equipamento à sala.
    await client.query(
      `
      INSERT INTO sgec.espaco_recurso (
        espaco_id,
        recurso_id,
        quantidade,
        criado_por,
        atualizado_por
      )
      VALUES ($1, $2, $3, $4, $4)
      ON CONFLICT (espaco_id, recurso_id)
      DO UPDATE SET
        quantidade = EXCLUDED.quantidade,
        atualizado_por = EXCLUDED.atualizado_por,
        atualizado_em = clock_timestamp()
      `,
      [espacoId, id, item.quantidade, usuarioId],
    );
  }

  // Impede remover equipamentos com reservas futuras.
  const { rows: ocupados } = await client.query(
    `
    SELECT r.nome
    FROM sgec.espaco_recurso er
    JOIN sgec.recurso r
      ON r.id = er.recurso_id
    WHERE er.espaco_id = $1
      AND NOT (er.recurso_id = ANY($2::bigint[]))
      AND EXISTS (
        SELECT 1
        FROM sgec.reserva_recurso rr
        JOIN sgec.reserva res
          ON res.id = rr.reserva_id
        WHERE rr.recurso_id = er.recurso_id
          AND res.espaco_id = $1
          AND res.status IN ('PENDENTE', 'APROVADA')
          AND res.fim > NOW()
      )
    `,
    [espacoId, ids],
  );

  if (ocupados.length) {
    const erro = new Error(
      `Não é possível remover equipamentos com reservas futuras: ${ocupados
        .map((item) => item.nome)
        .join(", ")}.`,
    );

    erro.statusCode = 409;
    throw erro;
  }

  // Remove apenas vínculos da sala, não os equipamentos globais.
  await client.query(
    `
    DELETE FROM sgec.espaco_recurso
    WHERE espaco_id = $1
      AND NOT (recurso_id = ANY($2::bigint[]))
    `,
    [espacoId, ids],
  );
}

export async function listarEspacos({ incluirInativos = false } = {}) {
  const { rows } = await pool.query(
    `
    SELECT ${campos}
    FROM sgec.espaco
    ${incluirInativos ? "" : "WHERE ativo = true"}
    ORDER BY nome ASC
    `,
  );

  return rows;
}

export async function buscarEspaco(id, incluirInativos = false) {
  const { rows } = await pool.query(
    `
    SELECT ${campos}
    FROM sgec.espaco
    WHERE id = $1
    ${incluirInativos ? "" : "AND ativo = true"}
    `,
    [id],
  );

  if (!rows[0]) {
    return null;
  }

  const recursos = await listarRecursosDoEspaco(pool, id);

  return {
    ...rows[0],
    recursos,
  };
}

export async function criarEspaco(dados, usuarioId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `
      INSERT INTO sgec.espaco (
        nome,
        tipo,
        capacidade,
        descricao,
        fuso_horario,
        buffer_minutos,
        ativo,
        criado_por,
        atualizado_por
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8)
      RETURNING ${campos}
      `,
      [
        dados.nome,
        dados.tipo,
        dados.capacidade,
        dados.descricao,
        dados.fuso_horario,
        dados.buffer_minutos,
        dados.ativo,
        usuarioId,
      ],
    );

    const espaco = rows[0];

    await sincronizarRecursos(client, espaco.id, dados.recursos, usuarioId);

    const recursos = await listarRecursosDoEspaco(client, espaco.id);

    await client.query("COMMIT");

    return {
      ...espaco,
      recursos,
    };
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

export async function atualizarEspaco(id, dados, usuarioId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `
      UPDATE sgec.espaco
      SET
        nome = $2,
        tipo = $3,
        capacidade = $4,
        descricao = $5,
        fuso_horario = $6,
        buffer_minutos = $7,
        ativo = $8,
        atualizado_por = $9,
        atualizado_em = clock_timestamp()
      WHERE id = $1
      RETURNING ${campos}
      `,
      [
        id,
        dados.nome,
        dados.tipo,
        dados.capacidade,
        dados.descricao,
        dados.fuso_horario,
        dados.buffer_minutos,
        dados.ativo,
        usuarioId,
      ],
    );

    if (!rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }

    await sincronizarRecursos(client, id, dados.recursos, usuarioId);

    const recursos = await listarRecursosDoEspaco(client, id);

    await client.query("COMMIT");

    return {
      ...rows[0],
      recursos,
    };
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

export async function alterarAtivoEspaco(id, ativo, usuarioId) {
  const { rows } = await pool.query(
    `
    UPDATE sgec.espaco
    SET
      ativo = $2,
      atualizado_por = $3,
      atualizado_em = clock_timestamp()
    WHERE id = $1
    RETURNING ${campos}
    `,
    [id, ativo, usuarioId],
  );

  return rows[0] ?? null;
}
