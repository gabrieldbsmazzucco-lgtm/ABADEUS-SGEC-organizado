import {
  obterMeuPerfilController,
  listarUsuariosController,
  alterarPerfilController,
} from "../controllers/usuariosController.js";

import { autenticar, exigirAdmin } from "../middlewares/autenticar.js";

export async function usuariosRoutes(app) {
  app.get(
    "/usuarios/me",
    { preHandler: [autenticar] },
    obterMeuPerfilController,
  );

  app.get(
    "/usuarios",
    { preHandler: [autenticar, exigirAdmin] },
    listarUsuariosController,
  );

  app.patch(
    "/usuarios/:id/perfil",
    { preHandler: [autenticar, exigirAdmin] },
    alterarPerfilController,
  );
}
