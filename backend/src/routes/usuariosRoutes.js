import {
  obterMeuPerfilController,
  listarUsuariosController,
  alterarPerfilController,
  editarUsuarioController,
  alterarStatusUsuarioController,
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

  app.patch(
    "/usuarios/:id",
    { preHandler: [autenticar, exigirAdmin] },
    editarUsuarioController,
  );

  app.patch(
    "/usuarios/:id/status",
    { preHandler: [autenticar, exigirAdmin] },
    alterarStatusUsuarioController,
  );
}
