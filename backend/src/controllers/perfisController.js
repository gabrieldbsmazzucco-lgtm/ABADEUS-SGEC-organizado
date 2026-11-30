import {
  solicitarPerfil,
  buscarMinhaSolicitacao,
  listarSolicitacoesPendentes,
  analisarSolicitacao,
  alterarPerfilUsuario,
  listarUsuarios,
} from "../services/perfisService.js";

const PERFIS_SOLICITAVEIS = ["GESTOR", "RECEPCAO"];

const PERFIS_VALIDOS = ["ADMIN", "GESTOR", "SOLICITANTE", "RECEPCAO"];

function erroInterno(request, reply, erro) {
  request.log.error(erro);

  return reply.code(500).send({
    sucesso: false,
    mensagem: "Erro interno ao processar a operação.",
  });
}

export async function solicitarPerfilController(request, reply) {
  try {
    const { perfil } = request.body ?? {};

    if (!PERFIS_SOLICITAVEIS.includes(perfil)) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "Selecione GESTOR ou RECEPCAO.",
      });
    }

    if (request.usuario.perfil !== "SOLICITANTE") {
      return reply.code(403).send({
        sucesso: false,
        mensagem: "Somente solicitantes podem pedir outro perfil.",
      });
    }

    const solicitacao = await solicitarPerfil(request.usuario.id, perfil);

    if (!solicitacao) {
      return reply.code(409).send({
        sucesso: false,
        mensagem: "Você já possui uma solicitação pendente.",
      });
    }

    return reply.code(201).send({
      sucesso: true,
      mensagem: "Solicitação enviada para aprovação.",
      solicitacao,
    });
  } catch (erro) {
    return erroInterno(request, reply, erro);
  }
}

export async function minhaSolicitacaoController(request, reply) {
  try {
    const solicitacao = await buscarMinhaSolicitacao(request.usuario.id);

    return reply.send({
      sucesso: true,
      solicitacao,
    });
  } catch (erro) {
    return erroInterno(request, reply, erro);
  }
}

export async function listarPendentesController(request, reply) {
  try {
    const solicitacoes = await listarSolicitacoesPendentes();

    return reply.send({
      sucesso: true,
      total: solicitacoes.length,
      solicitacoes,
    });
  } catch (erro) {
    return erroInterno(request, reply, erro);
  }
}

export async function analisarPerfilController(request, reply) {
  try {
    const id = Number(request.params.id);
    const { aprovar, observacao = null } = request.body ?? {};

    if (!Number.isSafeInteger(id) || id <= 0) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "ID da solicitação inválido.",
      });
    }

    if (typeof aprovar !== "boolean") {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "Informe aprovar como true ou false.",
      });
    }

    if (
      observacao !== null &&
      (typeof observacao !== "string" || observacao.length > 1000)
    ) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "Observação inválida.",
      });
    }

    const resultado = await analisarSolicitacao(
      id,
      request.usuario.id,
      aprovar,
      observacao,
    );

    if (resultado.erro) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.erro,
      });
    }

    return reply.send({
      sucesso: true,
      mensagem: aprovar
        ? "Perfil aprovado com sucesso."
        : "Solicitação rejeitada.",
      solicitacao: resultado.solicitacao,
    });
  } catch (erro) {
    return erroInterno(request, reply, erro);
  }
}

export async function listarUsuariosController(request, reply) {
  try {
    const usuarios = await listarUsuarios();

    return reply.send({
      sucesso: true,
      total: usuarios.length,
      usuarios,
    });
  } catch (erro) {
    return erroInterno(request, reply, erro);
  }
}

export async function alterarPerfilController(request, reply) {
  try {
    const id = Number(request.params.id);
    const { perfil } = request.body ?? {};

    if (!Number.isSafeInteger(id) || id <= 0) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "ID do usuário inválido.",
      });
    }

    if (!PERFIS_VALIDOS.includes(perfil)) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "Perfil inválido.",
      });
    }

    const resultado = await alterarPerfilUsuario(
      id,
      perfil,
      request.usuario.id,
    );

    if (resultado.erro) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.erro,
      });
    }

    return reply.send({
      sucesso: true,
      mensagem: "Perfil atualizado com sucesso.",
      usuario: resultado.usuario,
    });
  } catch (erro) {
    return erroInterno(request, reply, erro);
  }
}
