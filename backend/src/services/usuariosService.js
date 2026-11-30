import { pool } from "../config/database.js";

export async function buscarUsuarioPorAuthId(authUserId) {
  const resultado = await pool.query(
    `
    SELECT
      id,
      nome,
      email,
      perfil,
      empresa_id,
      ativo
    FROM sgec.usuario
    WHERE auth_user_id = $1
    LIMIT 1
    `,
    [authUserId],
  );

  return resultado.rows[0] ?? null;
}
