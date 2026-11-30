import {
  listarReservasRecepcao,
  registrarEntrada,
  registrarSaida,
  registrarNaoComparecimento,
  cancelarPelaRecepcao,
} from "../services/recepcaoService.js";

function idValido(request, reply) {
  const id = Number(request.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    reply.code(400).send({
      sucesso: false,
      mensagem: "ID da reserva inválido.",
    });
    return null;
  }

  return id;
}

function validarJustificativa(request, reply) {
  const justificativa =
    typeof request.body?.justificativa === "string"
      ? request.body.justificativa.trim()
      : "";

  if (justificativa.length < 3 || justificativa.length > 500) {
    reply.code(400).send({
      sucesso: false,
      mensagem: "Informe uma justificativa de 3 a 500 caracteres.",
    });
    return null;
  }

  return justificativa;
}

export async function listarRecepcaoController(request, reply) {
  try {
    const reservas = await listarReservasRecepcao();

    return reply.send({
      sucesso: true,
      reservas,
    });
  } catch (erro) {
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao listar reservas da recepção.",
    });
  }
}

export async function entradaController(request, reply) {
  const id = idValido(request, reply);
  if (id === null) return;

  try {
    const resultado = await registrarEntrada(id, request.usuario.id);

    if (resultado.codigo) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.mensagem,
      });
    }

    return reply.send({
      sucesso: true,
      mensagem: "Check-in registrado.",
      registro: resultado.registro,
    });
  } catch (erro) {
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao registrar check-in.",
    });
  }
}

export async function saidaController(request, reply) {
  const id = idValido(request, reply);
  if (id === null) return;

  try {
    const resultado = await registrarSaida(id, request.usuario.id);

    if (resultado.codigo) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.mensagem,
      });
    }

    return reply.send({
      sucesso: true,
      mensagem: "Check-out registrado.",
      registro: resultado.registro,
    });
  } catch (erro) {
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao registrar check-out.",
    });
  }
}

export async function ausenciaController(request, reply) {
  const id = idValido(request, reply);
  if (id === null) return;

  const justificativa = validarJustificativa(request, reply);
  if (justificativa === null) return;

  try {
    const resultado = await registrarNaoComparecimento(
      id,
      request.usuario.id,
      justificativa,
    );

    if (resultado.codigo) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.mensagem,
      });
    }

    return reply.send({
      sucesso: true,
      mensagem: "Não comparecimento registrado.",
      ...resultado,
    });
  } catch (erro) {
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao registrar ausência.",
    });
  }
}

export async function cancelarRecepcaoController(request, reply) {
  const id = idValido(request, reply);
  if (id === null) return;

  const justificativa = validarJustificativa(request, reply);
  if (justificativa === null) return;

  try {
    const resultado = await cancelarPelaRecepcao(
      id,
      request.usuario.id,
      justificativa,
    );

    if (resultado.codigo) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.mensagem,
      });
    }

    return reply.send({
      sucesso: true,
      mensagem: "Cancelamento informado registrado.",
      ...resultado,
    });
  } catch (erro) {
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao cancelar reserva.",
    });
  }
}
