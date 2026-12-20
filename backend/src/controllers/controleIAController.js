const {
  obterConfiguracao,
  alterarEstadoIA,
  obterConsumo,
  obterReservasPendentes,
  obterHistoricoConsumo,
} = require("../services/controleIAService");

// CONSULTAR CONFIGURAÇÃO DA IA
async function configuracao(req, res) {
  try {
    const resultado = await obterConfiguracao();
    res.json(resultado);
  } catch (erro) {
    console.error("Erro ao consultar configuração da IA:", erro);

    res.status(500).json({
      erro: "Não foi possível consultar a configuração da IA.",
    });
  }
}

// ATIVAR OU DESATIVAR IA
async function alterarEstado(req, res) {
  const { ativa } = req.body;

  if (typeof ativa !== "boolean") {
    return res.status(400).json({
      erro: "Informe se a IA deve ficar ativa ou desativada.",
    });
  }

  try {
    const resultado = await alterarEstadoIA(ativa);

    res.json({
      mensagem: ativa
        ? "Inteligência artificial ativada."
        : "Inteligência artificial desativada.",
      configuracao: resultado,
    });
  } catch (erro) {
    console.error("Erro ao alterar estado da IA:", erro);

    if (erro.message.startsWith("Ativação bloqueada:")) {
      return res.status(400).json({
        erro: erro.message,
      });
    }

    res.status(500).json({
      erro: "Não foi possível alterar o estado da IA.",
    });
  }
}

// CONSULTAR CONSUMO FINANCEIRO
async function consumo(req, res) {
  try {
    const resultado = await obterConsumo();
    res.json(resultado);
  } catch (erro) {
    console.error("Erro ao consultar consumo da IA:", erro);

    res.status(500).json({
      erro: "Não foi possível consultar o consumo da IA.",
    });
  }
}

// CONSULTAR RESERVAS PENDENTES
async function reservasPendentes(req, res) {
  try {
    const reservas = await obterReservasPendentes();
    res.json(reservas);
  } catch (erro) {
    console.error("Erro ao consultar reservas pendentes:", erro);

    res.status(500).json({
      erro: "Não foi possível consultar as reservas pendentes.",
    });
  }
}

// CONSULTAR HISTÓRICO FINANCEIRO
async function historicoConsumo(req, res) {
  try {
    const historico = await obterHistoricoConsumo();
    res.json(historico);
  } catch (erro) {
    console.error("Erro ao consultar histórico financeiro:", erro);

    res.status(500).json({
      erro: "Não foi possível consultar o histórico financeiro.",
    });
  }
}

module.exports = {
  configuracao,
  alterarEstado,
  consumo,
  reservasPendentes,
  historicoConsumo,
};
