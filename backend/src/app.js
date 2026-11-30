import Fastify from "fastify";
import cors from "@fastify/cors";

// Rotas existentes
import { healthRoutes } from "./routes/healthRoutes.js";
import { espacosRoutes } from "./routes/espacosRoutes.js";
import { usuariosRoutes } from "./routes/usuariosRoutes.js";
import { perfisRoutes } from "./routes/perfisRoutes.js";
import { recepcaoRoutes } from "./routes/recepcaoRoutes.js";
import { dashboardRoutes } from "./routes/dashboardRoutes.js";
import { relatoriosRoutes } from "./routes/relatoriosRoutes.js";
import { agendaRoutes } from "./routes/agendaRoutes.js";
import { aprovacoesRoutes } from "./routes/aprovacoesRoutes.js";
import { reservasRoutes } from "./routes/reservasRoutes.js";

// Novas rotas
import { pesquisaRoutes } from "./routes/pesquisaRoutes.js";
import { notificacoesInternasRoutes } from "./routes/notificacoesInternasRoutes.js";

export async function criarApp() {
  const app = Fastify({
    logger: true,
  });

  // Configuração do CORS
  await app.register(cors, {
    origin: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });

  // Rotas existentes
  await app.register(healthRoutes, {
    prefix: "/api",
  });

  await app.register(espacosRoutes, {
    prefix: "/api",
  });

  await app.register(usuariosRoutes, {
    prefix: "/api",
  });

  await app.register(perfisRoutes, {
    prefix: "/api",
  });

  await app.register(recepcaoRoutes, {
    prefix: "/api",
  });

  await app.register(dashboardRoutes, {
    prefix: "/api",
  });

  await app.register(relatoriosRoutes, {
    prefix: "/api",
  });

  await app.register(agendaRoutes, {
    prefix: "/api",
  });

  await app.register(aprovacoesRoutes, {
    prefix: "/api",
  });

  await app.register(reservasRoutes, {
    prefix: "/api",
  });

  // Pesquisa global
  await app.register(pesquisaRoutes, {
    prefix: "/api",
  });

  // Notificações internas
  await app.register(notificacoesInternasRoutes, {
    prefix: "/api",
  });

  return app;
}
