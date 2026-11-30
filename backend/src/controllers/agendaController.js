import { consultarAgenda } from "../services/agendaService.js";

function dataValida(valor) {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }

  const data = new Date(`${valor}T12:00:00Z`);

  return (
    !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor
  );
}

export async function consultarAgendaController(request, reply) {
  const { inicio, fim, espaco_id } = request.query || {};

  if (!dataValida(inicio) || !dataValida(fim) || inicio > fim) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "Período inválido.",
    });
  }

  const diferenca =
    (Date.parse(`${fim}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) /
    86400000;

  if (diferenca > 31) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "Consulte no máximo 32 dias.",
    });
  }

  if (espaco_id !== undefined && !/^[1-9]\d*$/.test(String(espaco_id))) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "Espaço inválido.",
    });
  }

  try {
    const dados = await consultarAgenda(
      inicio,
      fim,
      espaco_id || null,
      request.usuario?.perfil,
    );

    return reply.send({
      sucesso: true,
      ...dados,
    });
  } catch (erro) {
    request.log.error(erro, "Erro ao consultar agenda");

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Não foi possível carregar a agenda.",
    });
  }
}
