import {
  listarAprovacoesPendentes,
  decidirReserva,
} from "../services/aprovacoesService.js";

function idValido(valor) {
  return typeof valor === "string" && /^[1-9]\d*$/.test(valor);
}

export async function listarAprovacoesController(request, reply) {
  try {
    const reservas = await listarAprovacoesPendentes();

    return reply.send({
      sucesso: true,
      total: reservas.length,
      reservas,
    });
  } catch (erro) {
    request.log.error(erro, "Erro ao listar aprovações");

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Não foi possível listar as aprovações.",
    });
  }
}

async function executarDecisao(request, reply, decisao) {
  const { id } = request.params;
  const { justificativa } = request.body || {};

  if (!idValido(id)) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "ID da reserva inválido.",
    });
  }

  if (typeof justificativa !== "string" || justificativa.trim().length === 0) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "Informe uma justificativa para a decisão.",
    });
  }

  if (justificativa.trim().length > 2000) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "A justificativa deve ter até 2000 caracteres.",
    });
  }

  const operadorId = request.usuario?.id;
  const perfilOperador = request.usuario?.perfil;

  if (!operadorId) {
    return reply.code(401).send({
      sucesso: false,
      mensagem: "Usuário não identificado.",
    });
  }

  try {
    const resultado = await decidirReserva(
      id,
      operadorId,
      perfilOperador,
      decisao,
      justificativa.trim(),
    );

    if (resultado.codigo) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.mensagem,
      });
    }

    return reply.send({
      sucesso: true,
      mensagem:
        decisao === "APROVADA"
          ? "Reserva aprovada com sucesso."
          : "Reserva recusada com sucesso.",
      reserva: resultado.reserva,
    });
  } catch (erro) {
    request.log.error(erro, "Erro ao decidir reserva");

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Não foi possível registrar a decisão.",
    });
  }
}

export async function aprovarReservaController(request, reply) {
  return executarDecisao(request, reply, "APROVADA");
}

export async function recusarReservaController(request, reply) {
  return executarDecisao(request, reply, "RECUSADA");
}
