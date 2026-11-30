import { pool } from "../config/database.js";

export async function criarNotificacaoInterna(
  { usuarioId, reservaId = null, titulo, mensagem, tipo = "INFO" },
  client = pool,
) {
  const { rows } = await client.query(
    `INSERT INTO sgec.notificacao_interna (
       usuario_id,
       reserva_id,
       titulo,
       mensagem,
       tipo
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [usuarioId, reservaId, titulo, mensagem, tipo],
  );

  return rows[0];
}

export async function notificarResponsaveis(
  { reservaId, titulo, mensagem, tipo = "INFO", excluirUsuarioId = null },
  client = pool,
) {
  const { rows } = await client.query(
    `INSERT INTO sgec.notificacao_interna (
       usuario_id,
       reserva_id,
       titulo,
       mensagem,
       tipo
     )
     SELECT
       u.id,
       $1,
       $2,
       $3,
       $4
     FROM sgec.usuario u
     WHERE u.ativo = true
       AND u.perfil IN ('ADMIN', 'GESTOR')
       AND ($5::bigint IS NULL OR u.id <> $5)
     RETURNING id`,
    [reservaId, titulo, mensagem, tipo, excluirUsuarioId],
  );

  return rows.length;
}
