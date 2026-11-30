export function tratarErroBanco(erro) {
  switch (erro?.code) {
    case "23505":
      return {
        codigo: 409,
        mensagem: "Já existe um registro com esses dados.",
      };

    case "23503":
      return {
        codigo: 409,
        mensagem:
          "A operação não pode ser concluída devido a um vínculo com outro registro.",
      };

    case "23514":
      return {
        codigo: 400,
        mensagem: "Os dados não atendem às regras do sistema.",
      };

    case "22P02":
    case "22007":
    case "22008":
      return {
        codigo: 400,
        mensagem: "Um dos valores informados é inválido.",
      };

    case "40P01":
    case "40001":
      return {
        codigo: 409,
        mensagem: "Houve uma operação simultânea. Tente novamente.",
      };

    default:
      return {
        codigo: 500,
        mensagem: "Ocorreu um erro interno no sistema.",
      };
  }
}
