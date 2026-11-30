import { supabase } from "../config/supabase.js";
import { buscarUsuarioPorAuthId } from "../services/usuariosService.js";

export async function autenticar(request, reply) {
  try {
    const authorization = request.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return reply.code(401).send({
        sucesso: false,
        mensagem: "Token de autenticação não informado.",
      });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return reply.code(401).send({
        sucesso: false,
        mensagem: "Token de autenticação inválido.",
      });
    }

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return reply.code(401).send({
        sucesso: false,
        mensagem: "Sessão inválida ou expirada.",
      });
    }

    const usuario = await buscarUsuarioPorAuthId(data.user.id);

    if (!usuario) {
      return reply.code(404).send({
        sucesso: false,
        mensagem: "Usuário não encontrado no SGEC.",
      });
    }

    if (!usuario.ativo) {
      return reply.code(403).send({
        sucesso: false,
        mensagem: "Usuário desativado.",
      });
    }

    request.usuario = usuario;
  } catch (erro) {
    request.log.error(erro);

    return reply.code(500).send({
      sucesso: false,
      mensagem: "Erro ao autenticar usuário.",
    });
  }
}

export async function exigirAdmin(request, reply) {
  if (request.usuario?.perfil !== "ADMIN") {
    return reply.code(403).send({
      sucesso: false,
      mensagem: "Acesso permitido somente a administradores.",
    });
  }
}
