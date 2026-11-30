import { autenticar } from "../middlewares/autenticar.js";

import {
  listarEspacosController,
  buscarEspacoController,
  criarEspacoController,
  atualizarEspacoController,
  alterarAtivoEspacoController,
} from "../controllers/espacosController.js";

async function exigirGestorOuAdmin(req, reply) {
  if (!["ADMIN", "GESTOR"].includes(req.usuario?.perfil)) {
    return reply.code(403).send({
      sucesso: false,
      mensagem: "Acesso restrito a Administrador e Gestor.",
    });
  }
}

export async function espacosRoutes(app) {
  app.get("/espacos", { preHandler: [autenticar] }, listarEspacosController);

  app.get("/espacos/:id", { preHandler: [autenticar] }, buscarEspacoController);

  app.post(
    "/espacos",
    { preHandler: [autenticar, exigirGestorOuAdmin] },
    criarEspacoController,
  );

  app.put(
    "/espacos/:id",
    { preHandler: [autenticar, exigirGestorOuAdmin] },
    atualizarEspacoController,
  );

  app.patch(
    "/espacos/:id/ativo",
    { preHandler: [autenticar, exigirGestorOuAdmin] },
    alterarAtivoEspacoController,
  );
}
