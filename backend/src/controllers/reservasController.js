import {
  criarReserva,
  criarReservaRecepcao,
  obterOpcoesReserva,
  listarMinhasReservas,
  cancelarMinhaReserva,
} from "../services/reservasService.js";

import { tratarErroBanco } from "../utils/tratarErroBanco.js";

// Verifica se a data existe e está no formato YYYY-MM-DDTHH:mm.
function dataHoraValida(valor) {
  if (typeof valor !== "string") {
    return false;
  }

  const partes = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor);

  if (!partes) {
    return false;
  }

  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const hora = Number(partes[4]);
  const minuto = Number(partes[5]);

  if (
    ano < 1 ||
    ano > 9999 ||
    mes < 1 ||
    mes > 12 ||
    hora > 23 ||
    minuto > 59
  ) {
    return false;
  }

  const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();

  return dia >= 1 && dia <= diasNoMes;
}

// Evita repetir o tratamento de erros do banco.
function responderErro(req, reply, erro, mensagemPadrao) {
  req.log.error(erro);

  const resposta = tratarErroBanco(erro);

  return reply.code(resposta.codigo).send({
    sucesso: false,
    mensagem: resposta.codigo === 500 ? mensagemPadrao : resposta.mensagem,
  });
}

// Consultar espaços, recursos e termos de uso.
export async function opcoesReservaController(req, reply) {
  try {
    const opcoes = await obterOpcoesReserva();

    return reply.send({
      sucesso: true,
      ...opcoes,
    });
  } catch (erro) {
    return responderErro(
      req,
      reply,
      erro,
      "Erro ao carregar opções de reserva.",
    );
  }
}

// Criar uma nova reserva normal.
export async function criarReservaController(req, reply) {
  const dados = req.body ?? {};

  const id = Number(dados.espaco_id);
  const participantes = Number(dados.participantes);

  const recursos = Array.isArray(dados.recursos) ? dados.recursos : [];

  const dadosInvalidos =
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    !Number.isSafeInteger(participantes) ||
    participantes <= 0 ||
    !dataHoraValida(dados.inicio) ||
    !dataHoraValida(dados.fim) ||
    !Array.isArray(dados.recursos) ||
    recursos.length > 100 ||
    recursos.some(
      (recurso) =>
        !recurso ||
        !Number.isSafeInteger(Number(recurso.id)) ||
        Number(recurso.id) <= 0 ||
        !Number.isFinite(Number(recurso.quantidade)) ||
        Number(recurso.quantidade) <= 0,
    );

  if (dadosInvalidos) {
    return reply.code(400).send({
      sucesso: false,
      mensagem:
        "Dados da reserva inválidos. Verifique o espaço, os participantes, as datas e os recursos.",
    });
  }

  // Impede que um recurso seja solicitado duas vezes.
  const idsRecursos = recursos.map((recurso) => Number(recurso.id));

  if (new Set(idsRecursos).size !== idsRecursos.length) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "O mesmo recurso não pode aparecer mais de uma vez na reserva.",
    });
  }

  const observacoes = String(dados.observacoes ?? "").trim();

  if (observacoes.length > 2000) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "As observações devem ter no máximo 2000 caracteres.",
    });
  }

  try {
    const resultado = await criarReserva(
      {
        espaco_id: id,
        participantes,
        inicio: dados.inicio,
        fim: dados.fim,
        observacoes,
        aceitou_termo: dados.aceitou_termo === true,
        termo_uso_id: dados.termo_uso_id ?? null,
        recursos: recursos.map((recurso) => ({
          id: Number(recurso.id),
          quantidade: Number(recurso.quantidade),
        })),
      },
      req.usuario.id,
    );

    if (resultado.codigo) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.mensagem,
      });
    }

    return reply.code(201).send({
      sucesso: true,
      ...resultado,
    });
  } catch (erro) {
    return responderErro(req, reply, erro, "Erro ao registrar reserva.");
  }
}

// Criar uma reserva para uma pessoa externa, exclusivamente pela Recepção.
export async function criarReservaRecepcaoController(req, reply) {
  if (req.usuario?.perfil !== "RECEPCAO") {
    return reply.code(403).send({
      sucesso: false,
      mensagem: "Apenas a Recepção pode cadastrar reservas para terceiros.",
    });
  }

  const dados = req.body ?? {};
  const externo = dados.solicitante_externo ?? {};

  const id = Number(dados.espaco_id);
  const participantes = Number(dados.participantes);

  const recursos = Array.isArray(dados.recursos) ? dados.recursos : [];

  const dadosInvalidos =
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    !Number.isSafeInteger(participantes) ||
    participantes <= 0 ||
    !dataHoraValida(dados.inicio) ||
    !dataHoraValida(dados.fim) ||
    !Array.isArray(dados.recursos) ||
    recursos.length > 100 ||
    recursos.some(
      (recurso) =>
        !recurso ||
        !Number.isSafeInteger(Number(recurso.id)) ||
        Number(recurso.id) <= 0 ||
        !Number.isFinite(Number(recurso.quantidade)) ||
        Number(recurso.quantidade) <= 0,
    );

  if (dadosInvalidos) {
    return reply.code(400).send({
      sucesso: false,
      mensagem:
        "Dados da reserva inválidos. Verifique o espaço, os participantes, as datas e os recursos.",
    });
  }

  const idsRecursos = recursos.map((recurso) => Number(recurso.id));

  if (new Set(idsRecursos).size !== idsRecursos.length) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "O mesmo recurso não pode aparecer mais de uma vez na reserva.",
    });
  }

  const observacoes = String(dados.observacoes ?? "").trim();

  if (observacoes.length > 2000) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "As observações devem ter no máximo 2000 caracteres.",
    });
  }

  if (
    typeof externo.nome !== "string" ||
    typeof externo.telefone !== "string" ||
    (typeof externo.email !== "string" && externo.email != null) ||
    (typeof externo.instituicao !== "string" && externo.instituicao != null)
  ) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "Informe corretamente os dados da pessoa solicitante.",
    });
  }

  try {
    const resultado = await criarReservaRecepcao(
      {
        espaco_id: id,
        participantes,
        inicio: dados.inicio,
        fim: dados.fim,
        observacoes,
        aceitou_termo: dados.aceitou_termo === true,
        termo_uso_id: dados.termo_uso_id ?? null,
        recursos: recursos.map((recurso) => ({
          id: Number(recurso.id),
          quantidade: Number(recurso.quantidade),
        })),
      },
      req.usuario.id,
      {
        nome: externo.nome,
        telefone: externo.telefone,
        email: externo.email ?? null,
        instituicao: externo.instituicao ?? null,
      },
    );

    if (resultado.codigo) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.mensagem,
      });
    }

    return reply.code(201).send({
      sucesso: true,
      mensagem:
        "Reserva cadastrada para pessoa externa e enviada para aprovação.",
      ...resultado,
    });
  } catch (erro) {
    return responderErro(
      req,
      reply,
      erro,
      "Erro ao registrar reserva para pessoa externa.",
    );
  }
}

// Listar reservas do usuário autenticado.
export async function minhasReservasController(req, reply) {
  try {
    const reservas = await listarMinhasReservas(
      req.usuario.id,
      req.usuario.perfil,
    );

    return reply.send({
      sucesso: true,
      total: reservas.length,
      reservas,
    });
  } catch (erro) {
    return responderErro(req, reply, erro, "Erro ao carregar agendamentos.");
  }
}

// Cancelar uma reserva do próprio usuário.
export async function cancelarReservaController(req, reply) {
  const id = Number(req.params.id);

  const justificativa =
    typeof req.body?.justificativa === "string"
      ? req.body.justificativa.trim()
      : "";

  if (
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    justificativa.length < 3 ||
    justificativa.length > 500
  ) {
    return reply.code(400).send({
      sucesso: false,
      mensagem:
        "Informe uma reserva válida e uma justificativa de 3 a 500 caracteres.",
    });
  }

  try {
    const resultado = await cancelarMinhaReserva(
      id,
      req.usuario.id,
      justificativa,
      req.usuario.perfil,
    );

    if (resultado.codigo) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.mensagem,
      });
    }

    return reply.send({
      sucesso: true,
      mensagem: "Reserva cancelada com sucesso.",
      ...resultado,
    });
  } catch (erro) {
    return responderErro(req, reply, erro, "Erro ao cancelar reserva.");
  }
}
