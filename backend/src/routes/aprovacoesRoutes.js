import { autenticar } from "../middlewares/autenticar.js";

import {
  listarAprovacoesController,
  aprovarReservaController,
  recusarReservaController,
} from "../controllers/aprovacoesController.js";

async function exigirAdminOuGestor(request, reply) {
  if (!["ADMIN", "GESTOR"].includes(request.usuario?.perfil)) {
    return reply.code(403).send({
      sucesso: false,
      mensagem: "Acesso restrito a Administrador e Gestor.",
    });
  }
}

export async function aprovacoesRoutes(app) {
  const seguranca = {
    preHandler: [autenticar, exigirAdminOuGestor],
  };

  app.get("/aprovacoes", seguranca, listarAprovacoesController);

  app.patch("/aprovacoes/:id/aprovar", seguranca, aprovarReservaController);

  app.patch("/aprovacoes/:id/recusar", seguranca, recusarReservaController);
}
