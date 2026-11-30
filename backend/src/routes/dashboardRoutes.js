import { autenticar } from "../middlewares/autenticar.js";

import { resumoDashboardController } from "../controllers/dashboardController.js";

async function exigirAdminOuGestor(request, reply) {
  if (!["ADMIN", "GESTOR"].includes(request.usuario?.perfil)) {
    return reply.code(403).send({
      sucesso: false,
      mensagem: "Acesso restrito a Administrador e Gestor.",
    });
  }
}

export async function dashboardRoutes(app) {
  app.get(
    "/dashboard/resumo",
    {
      preHandler: [autenticar, exigirAdminOuGestor],
    },
    resumoDashboardController,
  );
}
