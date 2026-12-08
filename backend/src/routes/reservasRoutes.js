import { autenticar } from "../middlewares/autenticar.js";

import {
  criarReservaController,
  criarReservaRecepcaoController,
  opcoesReservaController,
  minhasReservasController,
  cancelarReservaController,
} from "../controllers/reservasController.js";

export async function reservasRoutes(app) {
  app.get(
    "/reservas/opcoes",
    { preHandler: [autenticar] },
    opcoesReservaController,
  );

  app.get(
    "/reservas/minhas",
    { preHandler: [autenticar] },
    minhasReservasController,
  );

  // Cadastro normal de reservas.
  app.post("/reservas", { preHandler: [autenticar] }, criarReservaController);

  // Cadastro de reserva para pessoa externa pela Recepção.
  app.post(
    "/reservas/recepcao",
    { preHandler: [autenticar] },
    criarReservaRecepcaoController,
  );

  app.patch(
    "/reservas/:id/cancelar",
    { preHandler: [autenticar] },
    cancelarReservaController,
  );
}
