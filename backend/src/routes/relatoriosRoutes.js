import { autenticar } from "../middlewares/autenticar.js";

import { relatorioUtilizacaoController } from "../controllers/relatoriosController.js";

async function exigirAdminOuGestor(request, reply) {
  if (!["ADMIN", "GESTOR"].includes(request.usuario?.perfil)) {
    return reply.code(403).send({
      sucesso: false,
      mensagem: "Acesso restrito a Administrador e Gestor.",
    });
  }
}

export async function relatoriosRoutes(app) {
  app.get(
    "/relatorios/utilizacao",
    {
      preHandler: [autenticar, exigirAdminOuGestor],
    },
    relatorioUtilizacaoController,
  );
}
