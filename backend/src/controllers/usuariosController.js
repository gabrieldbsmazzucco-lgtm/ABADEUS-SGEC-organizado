import {
  listarUsuarios,
  alterarPerfilUsuario,
  editarUsuario,
  alterarStatusUsuario,
} from "../services/perfisService.js";

export async function obterMeuPerfilController(request, reply) {
  return reply.send({
    sucesso: true,
    usuario: request.usuario,
  });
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
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao listar usuários.",
    });
  }
}

export async function alterarPerfilController(request, reply) {
  try {
    const id = Number(request.params.id);
    const { perfil } = request.body ?? {};

    const perfisValidos = ["ADMIN", "GESTOR", "SOLICITANTE", "RECEPCAO"];

    if (!Number.isSafeInteger(id) || id <= 0) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "ID inválido.",
      });
    }

    if (!perfisValidos.includes(perfil)) {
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
      usuario: resultado.usuario,
    });
  } catch (erro) {
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao alterar perfil.",
    });
  }
}
export async function editarUsuarioController(request, reply) {
  try {
    const id = Number(request.params.id);
    const { nome, email, perfil } = request.body ?? {};

    const perfisValidos = ["ADMIN", "GESTOR", "SOLICITANTE", "RECEPCAO"];

    if (!Number.isSafeInteger(id) || id <= 0) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "ID inválido.",
      });
    }

    if (
      (nome !== undefined && (typeof nome !== "string" || !nome.trim())) ||
      (email !== undefined &&
        (typeof email !== "string" ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) ||
      (perfil !== undefined && !perfisValidos.includes(perfil))
    ) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "Dados do usuário inválidos.",
      });
    }

    const resultado = await editarUsuario(
      id,
      {
        nome: nome?.trim(),
        email: email?.trim().toLowerCase(),
        perfil,
      },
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
      usuario: resultado.usuario,
    });
  } catch (erro) {
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao editar usuário.",
    });
  }
}
export async function alterarStatusUsuarioController(request, reply) {
  try {
    const id = Number(request.params.id);
    const { ativo } = request.body ?? {};

    if (!Number.isSafeInteger(id) || id <= 0) {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "ID inválido.",
      });
    }

    if (typeof ativo !== "boolean") {
      return reply.code(400).send({
        sucesso: false,
        mensagem: "Informe se o usuário deve ficar ativo ou inativo.",
      });
    }

    const resultado = await alterarStatusUsuario(id, ativo, request.usuario.id);

    if (resultado.erro) {
      return reply.code(resultado.codigo).send({
        sucesso: false,
        mensagem: resultado.erro,
      });
    }

    return reply.send({
      sucesso: true,
      usuario: resultado.usuario,
    });
  } catch (erro) {
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao alterar situação do usuário.",
    });
  }
}
