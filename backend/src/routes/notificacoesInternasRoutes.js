import { pool } from "../config/database.js";
import { autenticar } from "../middlewares/autenticar.js";

export async function notificacoesInternasRoutes(app) {
  app.get(
    "/notificacoes-internas",
    { preHandler: autenticar },
    async (request, reply) => {
      try {
        const [lista, contador] = await Promise.all([
          pool.query(
            `SELECT
               id,
               reserva_id,
               titulo,
               mensagem,
               tipo,
               lida,
               criado_em
             FROM sgec.notificacao_interna
             WHERE usuario_id = $1
             ORDER BY criado_em DESC, id DESC
             LIMIT 100`,
            [request.usuario.id],
          ),
          pool.query(
            `SELECT COUNT(*)::int AS total
             FROM sgec.notificacao_interna
             WHERE usuario_id = $1
               AND lida = false`,
            [request.usuario.id],
          ),
        ]);

        return reply.send({
          sucesso: true,
          totalNaoLidas: contador.rows[0].total,
          notificacoes: lista.rows,
        });
      } catch (erro) {
        request.log.error(erro);

        return reply.code(500).send({
          sucesso: false,
          mensagem: "Erro ao carregar notificações.",
        });
      }
    },
  );

  app.patch(
    "/notificacoes-internas/ler-todas",
    { preHandler: autenticar },
    async (request, reply) => {
      try {
        const resultado = await pool.query(
          `UPDATE sgec.notificacao_interna
           SET
             lida = true,
             lida_em = NOW()
           WHERE usuario_id = $1
             AND lida = false`,
          [request.usuario.id],
        );

        return reply.send({
          sucesso: true,
          atualizadas: resultado.rowCount,
        });
      } catch (erro) {
        request.log.error(erro);

        return reply.code(500).send({
          sucesso: false,
          mensagem: "Erro ao atualizar notificações.",
        });
      }
    },
  );

  app.patch(
    "/notificacoes-internas/:id/ler",
    { preHandler: autenticar },
    async (request, reply) => {
      const id = Number(request.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return reply.code(400).send({
          sucesso: false,
          mensagem: "ID inválido.",
        });
      }

      try {
        const resultado = await pool.query(
          `UPDATE sgec.notificacao_interna
           SET
             lida = true,
             lida_em = NOW()
           WHERE id = $1
             AND usuario_id = $2
             AND lida = false
           RETURNING id`,
          [id, request.usuario.id],
        );

        if (!resultado.rows.length) {
          return reply.code(404).send({
            sucesso: false,
            mensagem: "Notificação não encontrada ou já lida.",
          });
        }

        return reply.send({
          sucesso: true,
          mensagem: "Notificação marcada como lida.",
        });
      } catch (erro) {
        request.log.error(erro);

        return reply.code(500).send({
          sucesso: false,
          mensagem: "Erro ao marcar notificação.",
        });
      }
    },
  );
}
