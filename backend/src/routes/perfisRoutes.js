import {
  solicitarPerfilController,
  minhaSolicitacaoController,
  listarPendentesController,
  analisarPerfilController,
} from "../controllers/perfisController.js";

import { autenticar, exigirAdmin } from "../middlewares/autenticar.js";

export async function perfisRoutes(app) {
  app.post(
    "/perfis/solicitar",
    { preHandler: [autenticar] },
    solicitarPerfilController,
  );

  app.get(
    "/perfis/minha-solicitacao",
    { preHandler: [autenticar] },
    minhaSolicitacaoController,
  );

  app.get(
    "/perfis/pendentes",
    { preHandler: [autenticar, exigirAdmin] },
    listarPendentesController,
  );

  app.patch(
    "/perfis/:id/analisar",
    { preHandler: [autenticar, exigirAdmin] },
    analisarPerfilController,
  );
}
