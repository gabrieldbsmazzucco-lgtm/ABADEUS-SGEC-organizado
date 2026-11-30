import { pool } from "../config/database.js";
import { autenticar } from "../middlewares/autenticar.js";

export async function pesquisaRoutes(app) {
  app.get("/pesquisa", { preHandler: [autenticar] }, async (request, reply) => {
    const q = String(request.query?.q ?? "").trim();

    if (!q || q.length > 100) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "Informe de 1 a 100 caracteres.",
      });
    }

    const usuario = request.usuario;

    const perfisValidos = ["ADMIN", "GESTOR", "RECEPCAO", "SOLICITANTE"];

    if (!perfisValidos.includes(usuario.perfil)) {
      return reply.code(403).send({
        sucesso: false,
        mensagem: "Perfil sem permissão para pesquisar.",
      });
    }

    // Escapa caracteres especiais do ILIKE.
    // Usa ! como caractere de escape.
    const termo = `%${q.replace(/[!%_]/g, (caractere) => `!${caractere}`)}%`;

    try {
      // Pesquisa espaços ativos.
      const espacos = await pool.query(
        `SELECT id, nome, tipo
           FROM sgec.espaco
           WHERE ativo = true
             AND nome ILIKE $1 ESCAPE '!'
           ORDER BY nome
           LIMIT 8`,
        [termo],
      );

      // Pesquisa reservas com filtro por perfil.
      const reservas = await pool.query(
        `SELECT
             r.id,
             e.nome AS espaco,
             r.status
           FROM sgec.reserva r
           JOIN sgec.espaco e
             ON e.id = r.espaco_id
           WHERE (
             $3::text IN ('ADMIN', 'GESTOR')

             OR (
               $3::text = 'RECEPCAO'
               AND r.status = 'APROVADA'
             )

             OR (
               $3::text = 'SOLICITANTE'
               AND r.solicitante_id = $2
             )
           )
           AND (
             r.id::text = $4
             OR e.nome ILIKE $1 ESCAPE '!'
           )
           ORDER BY r.id DESC
           LIMIT 8`,
        [termo, usuario.id, usuario.perfil, q],
      );

      // Apenas ADMIN pode pesquisar usuários.
      let usuarios = { rows: [] };

      if (usuario.perfil === "ADMIN") {
        usuarios = await pool.query(
          `SELECT id, nome, email
             FROM sgec.usuario
             WHERE nome ILIKE $1 ESCAPE '!'
                OR email ILIKE $1 ESCAPE '!'
             ORDER BY nome
             LIMIT 8`,
          [termo],
        );
      }

      const resultados = [
        ...espacos.rows.map((espaco) => ({
          id: espaco.id,
          tipo: "ESPAÇO",
          titulo: espaco.nome,
          descricao: espaco.tipo,
          tela: "espacos",
        })),

        ...reservas.rows.map((reserva) => ({
          id: reserva.id,
          tipo: "RESERVA",
          titulo: `Reserva #${reserva.id}`,
          descricao: `${reserva.espaco} · ${reserva.status}`,
          tela:
            usuario.perfil === "SOLICITANTE"
              ? "agendamentos"
              : usuario.perfil === "RECEPCAO"
                ? "recepcao"
                : "agenda",
        })),

        ...usuarios.rows.map((usuarioEncontrado) => ({
          id: usuarioEncontrado.id,
          tipo: "USUÁRIO",
          titulo: usuarioEncontrado.nome,
          descricao: usuarioEncontrado.email,
          tela: "usuarios",
        })),
      ];

      return reply.send({
        sucesso: true,
        total: resultados.length,
        resultados,
      });
    } catch (erro) {
      request.log.error(erro);

      return reply.code(500).send({
        sucesso: false,
        mensagem: "Não foi possível realizar a pesquisa.",
      });
    }
  });
}
