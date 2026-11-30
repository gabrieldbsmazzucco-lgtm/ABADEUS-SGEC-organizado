import { pool } from "../config/database.js";

export async function solicitarPerfil(usuarioId, perfilSolicitado) {
  const resultado = await pool.query(
    `
    INSERT INTO sgec.solicitacao_perfil (
      usuario_id,
      perfil_solicitado
    )
    VALUES ($1, $2)
    ON CONFLICT (usuario_id)
      WHERE status = 'PENDENTE'
    DO NOTHING
    RETURNING *
    `,
    [usuarioId, perfilSolicitado],
  );

  return resultado.rows[0] ?? null;
}

export async function buscarMinhaSolicitacao(usuarioId) {
  const resultado = await pool.query(
    `
    SELECT *
    FROM sgec.solicitacao_perfil
    WHERE usuario_id = $1
    ORDER BY solicitado_em DESC, id DESC
    LIMIT 1
    `,
    [usuarioId],
  );

  return resultado.rows[0] ?? null;
}

export async function listarSolicitacoesPendentes() {
  const resultado = await pool.query(`
    SELECT
      s.id,
      s.usuario_id,
      u.nome,
      u.email,
      u.perfil AS perfil_atual,
      s.perfil_solicitado,
      s.status,
      s.solicitado_em
    FROM sgec.solicitacao_perfil s
    INNER JOIN sgec.usuario u
      ON u.id = s.usuario_id
    WHERE s.status = 'PENDENTE'
    ORDER BY s.solicitado_em ASC, s.id ASC
  `);

  return resultado.rows;
}

export async function analisarSolicitacao(
  solicitacaoId,
  adminId,
  aprovar,
  observacao,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const consulta = await client.query(
      `
      SELECT *
      FROM sgec.solicitacao_perfil
      WHERE id = $1
      FOR UPDATE
      `,
      [solicitacaoId],
    );

    const solicitacao = consulta.rows[0];

    if (!solicitacao) {
      await client.query("ROLLBACK");
      return { erro: "Solicitação não encontrada.", codigo: 404 };
    }

    if (solicitacao.status !== "PENDENTE") {
      await client.query("ROLLBACK");
      return { erro: "Solicitação já analisada.", codigo: 409 };
    }

    const usuarioResult = await client.query(
      `
      SELECT id, perfil, ativo
      FROM sgec.usuario
      WHERE id = $1
      FOR UPDATE
      `,
      [solicitacao.usuario_id],
    );

    const usuario = usuarioResult.rows[0];

    if (!usuario || !usuario.ativo) {
      await client.query("ROLLBACK");
      return { erro: "Usuário inexistente ou desativado.", codigo: 409 };
    }

    if (aprovar && usuario.perfil !== "SOLICITANTE") {
      await client.query("ROLLBACK");
      return {
        erro: "O usuário não possui mais o perfil de solicitante.",
        codigo: 409,
      };
    }

    if (aprovar) {
      await client.query(
        `
        UPDATE sgec.usuario
        SET perfil = $1
        WHERE id = $2
        `,
        [solicitacao.perfil_solicitado, solicitacao.usuario_id],
      );
    }

    const resultado = await client.query(
      `
      UPDATE sgec.solicitacao_perfil
      SET
        status = $1,
        analisado_por = $2,
        analisado_em = NOW(),
        observacao = $3
      WHERE id = $4
      RETURNING *
      `,
      [aprovar ? "APROVADA" : "REJEITADA", adminId, observacao, solicitacaoId],
    );

    await client.query("COMMIT");

    return { solicitacao: resultado.rows[0] };
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

export async function alterarPerfilUsuario(usuarioId, novoPerfil, adminId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const resultado = await client.query(
      `
      SELECT id, nome, email, perfil, ativo
      FROM sgec.usuario
      WHERE id = $1
      FOR UPDATE
      `,
      [usuarioId],
    );

    const usuario = resultado.rows[0];

    if (!usuario) {
      await client.query("ROLLBACK");
      return { erro: "Usuário não encontrado.", codigo: 404 };
    }

    if (!usuario.ativo) {
      await client.query("ROLLBACK");
      return { erro: "Usuário desativado.", codigo: 409 };
    }

    if (usuarioId === adminId && novoPerfil !== "ADMIN") {
      await client.query("ROLLBACK");
      return {
        erro: "Você não pode remover seu próprio perfil de administrador.",
        codigo: 403,
      };
    }

    const atualizacao = await client.query(
      `
      UPDATE sgec.usuario
      SET perfil = $1
      WHERE id = $2
      RETURNING id, nome, email, perfil, ativo
      `,
      [novoPerfil, usuarioId],
    );

    // Solicitações antigas não devem permanecer pendentes
    // depois de uma alteração administrativa direta.
    await client.query(
      `
      UPDATE sgec.solicitacao_perfil
      SET
        status = 'REJEITADA',
        analisado_por = $1,
        analisado_em = NOW(),
        observacao = 'Encerrada por alteração administrativa de perfil.'
      WHERE usuario_id = $2
        AND status = 'PENDENTE'
      `,
      [adminId, usuarioId],
    );

    await client.query("COMMIT");

    return { usuario: atualizacao.rows[0] };
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

export async function listarUsuarios() {
  const resultado = await pool.query(`
    SELECT id, nome, email, perfil, empresa_id, ativo
    FROM sgec.usuario
    ORDER BY nome ASC, id ASC
  `);

  return resultado.rows;
}
