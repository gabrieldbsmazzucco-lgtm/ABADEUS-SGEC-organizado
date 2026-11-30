import { autenticar } from "../middlewares/autenticar.js";

import { consultarAgendaController } from "../controllers/agendaController.js";

export async function agendaRoutes(app) {
  app.get(
    "/agenda",
    {
      preHandler: [autenticar],
    },
    consultarAgendaController,
  );
}
