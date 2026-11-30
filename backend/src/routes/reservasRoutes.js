import { autenticar } from "../middlewares/autenticar.js";

import {
  criarReservaController,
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

  app.post("/reservas", { preHandler: [autenticar] }, criarReservaController);

  app.patch(
    "/reservas/:id/cancelar",
    { preHandler: [autenticar] },
    cancelarReservaController,
  );
}
