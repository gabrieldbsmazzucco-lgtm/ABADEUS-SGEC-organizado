import {
  listarEspacos,
  buscarEspaco,
  criarEspaco,
  atualizarEspaco,
  alterarAtivoEspaco,
} from "../services/espacosService.js";

const TIPOS = new Set(["COWORKING", "LABORATORIO", "SALA_REUNIAO"]);

const podeGerenciar = (req) =>
  ["ADMIN", "GESTOR"].includes(req.usuario?.perfil);

function validarId(req) {
  const id = Number(req.params.id);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validarDados(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { erro: "Dados inválidos." };
  }

  const nome = typeof body.nome === "string" ? body.nome.trim() : "";
  const tipo = body.tipo;
  const capacidade = body.capacidade;
  const descricao = body.descricao == null ? null : body.descricao;
  const fuso_horario = body.fuso_horario ?? "America/Sao_Paulo";
  const buffer_minutos = body.buffer_minutos ?? 15;
  const ativo = body.ativo ?? true;

  if (!nome || nome.length > 150) {
    return {
      erro: "Nome obrigatório (máximo 150 caracteres).",
    };
  }

  if (!TIPOS.has(tipo)) {
    return {
      erro: "Tipo deve ser COWORKING, LABORATORIO ou SALA_REUNIAO.",
    };
  }

  if (!Number.isSafeInteger(capacidade) || capacidade <= 0) {
    return {
      erro: "Capacidade deve ser um inteiro maior que zero.",
    };
  }

  if (
    descricao !== null &&
    (typeof descricao !== "string" || descricao.length > 5000)
  ) {
    return {
      erro: "Descrição inválida (máximo 5000 caracteres).",
    };
  }

  if (
    typeof fuso_horario !== "string" ||
    !fuso_horario ||
    fuso_horario.length > 100
  ) {
    return {
      erro: "Fuso horário inválido.",
    };
  }

  try {
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: fuso_horario,
    });
  } catch {
    return {
      erro: "Fuso horário desconhecido.",
    };
  }

  if (
    !Number.isSafeInteger(buffer_minutos) ||
    buffer_minutos < 0 ||
    buffer_minutos > 1440
  ) {
    return {
      erro: "Buffer deve estar entre 0 e 1440 minutos.",
    };
  }

  if (typeof ativo !== "boolean") {
    return {
      erro: "Ativo deve ser verdadeiro ou falso.",
    };
  }

  // Valida os equipamentos informados no formulário.
  const recursos = body.recursos ?? [];

  if (!Array.isArray(recursos) || recursos.length > 100) {
    return {
      erro: "Informe uma lista de até 100 equipamentos.",
    };
  }

  const vistos = new Set();
  const normalizados = [];

  for (const item of recursos) {
    const nomeRecurso = typeof item?.nome === "string" ? item.nome.trim() : "";

    const unidade =
      typeof item?.unidade === "string"
        ? item.unidade.trim().toUpperCase()
        : "UN";

    const quantidade = item?.quantidade;

    const chave = `${nomeRecurso.toLocaleLowerCase("pt-BR")}|${unidade}`;

    if (
      !nomeRecurso ||
      nomeRecurso.length > 150 ||
      !unidade ||
      unidade.length > 30 ||
      !Number.isSafeInteger(quantidade) ||
      quantidade <= 0 ||
      quantidade > 99999999999 ||
      vistos.has(chave)
    ) {
      return {
        erro: "Equipamentos inválidos: informe nome, quantidade inteira positiva e evite duplicados.",
      };
    }

    vistos.add(chave);

    normalizados.push({
      nome: nomeRecurso,
      unidade,
      quantidade,
    });
  }

  return {
    dados: {
      nome,
      tipo,
      capacidade,
      descricao,
      fuso_horario,
      buffer_minutos,
      ativo,
      recursos: normalizados,
    },
  };
}

function erroBanco(err, req, reply) {
  if (err.statusCode === 409) {
    return reply.code(409).send({
      sucesso: false,
      mensagem: err.message,
    });
  }

  if (err.code === "23505") {
    return reply.code(409).send({
      sucesso: false,
      mensagem: "Já existe um espaço com esse nome.",
    });
  }

  if (err.code === "23503") {
    return reply.code(409).send({
      sucesso: false,
      mensagem: "O usuário responsável não existe.",
    });
  }

  if (err.code === "23514") {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "Dados não atendem às regras do banco.",
    });
  }

  req.log.error(err);

  return reply.code(500).send({
    sucesso: false,
    mensagem: "Erro ao acessar os espaços.",
  });
}

export async function listarEspacosController(req, reply) {
  try {
    const espacos = await listarEspacos({
      incluirInativos: podeGerenciar(req),
    });

    return reply.send({
      sucesso: true,
      espacos,
    });
  } catch (err) {
    return erroBanco(err, req, reply);
  }
}

export async function buscarEspacoController(req, reply) {
  const id = validarId(req);

  if (!id) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "ID inválido.",
    });
  }

  try {
    const espaco = await buscarEspaco(id, podeGerenciar(req));

    if (!espaco) {
      return reply.code(404).send({
        sucesso: false,
        mensagem: "Espaço não encontrado.",
      });
    }

    return reply.send({
      sucesso: true,
      espaco,
    });
  } catch (err) {
    return erroBanco(err, req, reply);
  }
}

export async function criarEspacoController(req, reply) {
  const validacao = validarDados(req.body);

  if (validacao.erro) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: validacao.erro,
    });
  }

  try {
    const espaco = await criarEspaco(validacao.dados, req.usuario.id);

    return reply.code(201).send({
      sucesso: true,
      espaco,
    });
  } catch (err) {
    return erroBanco(err, req, reply);
  }
}

export async function atualizarEspacoController(req, reply) {
  const id = validarId(req);

  if (!id) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "ID inválido.",
    });
  }

  const validacao = validarDados(req.body);

  if (validacao.erro) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: validacao.erro,
    });
  }

  try {
    const espaco = await atualizarEspaco(id, validacao.dados, req.usuario.id);

    if (!espaco) {
      return reply.code(404).send({
        sucesso: false,
        mensagem: "Espaço não encontrado.",
      });
    }

    return reply.send({
      sucesso: true,
      espaco,
    });
  } catch (err) {
    return erroBanco(err, req, reply);
  }
}

export async function alterarAtivoEspacoController(req, reply) {
  const id = validarId(req);

  if (!id) {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "ID inválido.",
    });
  }

  if (typeof req.body?.ativo !== "boolean") {
    return reply.code(400).send({
      sucesso: false,
      mensagem: "Informe ativo como true ou false.",
    });
  }

  try {
    const espaco = await alterarAtivoEspaco(id, req.body.ativo, req.usuario.id);

    if (!espaco) {
      return reply.code(404).send({
        sucesso: false,
        mensagem: "Espaço não encontrado.",
      });
    }

    return reply.send({
      sucesso: true,
      espaco,
    });
  } catch (err) {
    return erroBanco(err, req, reply);
  }
}
