import { obterResumoDashboard } from "../services/dashboardService.js";

export async function resumoDashboardController(request, reply) {
  try {
    const dados = await obterResumoDashboard();

    return reply.send({
      sucesso: true,
      ...dados,
    });
  } catch (erro) {
    request.log.error(erro, "Erro ao carregar dashboard");

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Não foi possível carregar o resumo do dashboard.",
    });
  }
}
