import { autenticar } from "../middlewares/autenticar.js";

import {
  listarRecepcaoController,
  entradaController,
  saidaController,
  ausenciaController,
  cancelarRecepcaoController,
} from "../controllers/recepcaoController.js";

async function permitirRecepcao(request, reply) {
  if (!["RECEPCAO", "ADMIN"].includes(request.usuario?.perfil)) {
    return reply.code(403).send({
      sucesso: false,
      mensagem: "Acesso restrito à Recepção e ao Administrador.",
    });
  }
}

export async function recepcaoRoutes(app) {
  const seguranca = {
    preHandler: [autenticar, permitirRecepcao],
  };

  app.get("/recepcao/reservas", seguranca, listarRecepcaoController);

  app.patch("/recepcao/reservas/:id/checkin", seguranca, entradaController);

  app.patch("/recepcao/reservas/:id/checkout", seguranca, saidaController);

  app.patch("/recepcao/reservas/:id/ausencia", seguranca, ausenciaController);

  app.patch(
    "/recepcao/reservas/:id/cancelar",
    seguranca,
    cancelarRecepcaoController,
  );
}
