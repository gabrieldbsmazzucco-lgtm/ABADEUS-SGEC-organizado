import { obterRelatorioUtilizacao } from "../services/relatoriosService.js";

export async function relatorioUtilizacaoController(request, reply) {
  const { inicio, fim, espaco_id } = request.query || {};

  const valido = (v) =>
    typeof v === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    !Number.isNaN(Date.parse(`${v}T12:00:00Z`)) &&
    new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v;

  if (!valido(inicio) || !valido(fim) || inicio > fim) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "Informe um período válido (início e fim).",
    });
  }

  const dias =
    (Date.parse(`${fim}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) /
    86400000;

  if (dias > 366) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "O período máximo é de 367 dias.",
    });
  }

  if (espaco_id !== undefined && !/^[1-9]\d*$/.test(String(espaco_id))) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "Espaço inválido.",
    });
  }

  try {
    const dados = await obterRelatorioUtilizacao(
      inicio,
      fim,
      espaco_id || null,
    );

    return reply.send({
      sucesso: true,
      ...dados,
    });
  } catch (erro) {
    request.log.error(erro, "Erro no relatório de utilização");

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Não foi possível carregar o relatório.",
    });
  }
}
