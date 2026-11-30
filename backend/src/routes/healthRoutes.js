import { pool } from "../config/database.js";

export async function healthRoutes(app) {
  // Testar se o backend está funcionando
  app.get("/health", async () => {
    return {
      status: "Backend funcionando!",
      projeto: "ABADEUS SGEC",
    };
  });

  // Testar a conexão com o PostgreSQL do Supabase
  app.get("/health/database", async (request, reply) => {
    try {
      const resultado = await pool.query(
        "SELECT current_database() AS banco, NOW() AS horario",
      );

      return {
        status: "Banco conectado!",
        dados: resultado.rows[0],
      };
    } catch (erro) {
      // Mostrar o erro detalhado no terminal do VS Code
      console.error("ERRO POSTGRESQL:", {
        message: erro.message,
        code: erro.code,
      });

      // Mostrar apenas o código do erro no navegador
      return reply.code(500).send({
        status: "Erro ao conectar ao banco",
        codigo: erro.code || "DESCONHECIDO",
      });
    }
  });
}
