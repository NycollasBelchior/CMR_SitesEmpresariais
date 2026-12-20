
const API_URL = import.meta.env.VITE_API_URL || "http://192.168.2.50:3000/api";

// ========================================
// CLIENTES
// ========================================

export async function listarClientes() {
  const resposta = await fetch(`${API_URL}/clientes`);

  if (!resposta.ok) {
    throw new Error("Não foi possível carregar os clientes");
  }

  return resposta.json();
}

export async function salvarCliente(cliente, id) {
  const resposta = await fetch(`${API_URL}/clientes${id ? `/${id}` : ""}`, {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cliente),
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao salvar cliente");
  }

  return dados;
}

export async function excluirCliente(id) {
  const resposta = await fetch(`${API_URL}/clientes/${id}`, {
    method: "DELETE",
  });

  if (!resposta.ok) {
    throw new Error("Erro ao excluir cliente");
  }
}

// ========================================
// HISTÓRICO DE CONTATOS
// ========================================

export async function listarHistorico(clienteId) {
  const resposta = await fetch(
    `${API_URL}/clientes/${clienteId}/historico`
  );

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao carregar histórico");
  }

  return dados;
}

export async function salvarHistorico(clienteId, registro) {
  const resposta = await fetch(
    `${API_URL}/clientes/${clienteId}/historico`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(registro),
    }
  );

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao registrar contato");
  }

  return dados;
}

export async function excluirHistorico(clienteId, historicoId) {
  const resposta = await fetch(
    `${API_URL}/clientes/${clienteId}/historico/${historicoId}`,
    {
      method: "DELETE",
    }
  );

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao excluir registro");
  }

  return dados;
}

// ========================================
// TAREFAS
// ========================================

export async function listarTarefas() {
  const resposta = await fetch(`${API_URL}/tarefas`);

  if (!resposta.ok) {
    throw new Error("Não foi possível carregar as tarefas");
  }

  return resposta.json();
}

export async function salvarTarefa(tarefa, id) {
  const resposta = await fetch(
    `${API_URL}/tarefas${id ? `/${id}` : ""}`,
    {
      method: id ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(tarefa),
    }
  );

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao salvar tarefa");
  }

  return dados;
}

export async function excluirTarefa(id) {
  const resposta = await fetch(`${API_URL}/tarefas/${id}`, {
    method: "DELETE",
  });

  if (!resposta.ok) {
    throw new Error("Erro ao excluir tarefa");
  }
}

export async function concluirTarefa(tarefa) {
  return salvarTarefa(
    {
      titulo: tarefa.titulo,
      descricao: tarefa.descricao,
      data_vencimento: tarefa.data_vencimento,
      status: tarefa.status === "Concluída" ? "Pendente" : "Concluída",
    },
    tarefa.id
  );
}

// ========================================
// SUGESTÕES DA IA
// ========================================

export async function listarSugestoes(nichoId = null) {
  const url = nichoId
    ? `${API_URL}/sugestoes?nichoId=${nichoId}`
    : `${API_URL}/sugestoes`;

  const resposta = await fetch(url);
  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(
      dados.erro || `Erro ao carregar sugestões. Status: ${resposta.status}`
    );
  }

  return dados;
}

// ANALISAR UMA EMPRESA INDIVIDUALMENTE COM IA
export async function analisarSugestao(id) {
  const resposta = await fetch(`${API_URL}/sugestoes/${id}/analisar`, {
    method: "POST"
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Não foi possível analisar a empresa");
  }

  return dados;
}


 // ANALISAR EMPRESAS EM LOTE COM IA
export async function analisarSugestoesEmLote() {
  const resposta = await fetch(`${API_URL}/sugestoes/analisar-lote`, {
    method: "POST"
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Não foi possível analisar as empresas");
  }

  return dados;
}


export async function salvarSugestao(sugestao) {
  const resposta = await fetch(`${API_URL}/sugestoes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(sugestao),
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao cadastrar sugestão");
  }

  return dados;
}

export async function aceitarSugestao(id) {
  const resposta = await fetch(
    `${API_URL}/sugestoes/${id}/aceitar`,
    { method: "PUT" }
  );

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao aceitar sugestão");
  }

  return dados;
}

export async function recusarSugestao(id) {
  const resposta = await fetch(
    `${API_URL}/sugestoes/${id}/recusar`,
    { method: "PUT" }
  );

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao recusar sugestão");
  }

  return dados;
}

// ========================================
// NICHOS
// ========================================

export async function listarNichos() {
  const resposta = await fetch(`${API_URL}/nichos`);

  if (!resposta.ok) {
    throw new Error("Erro ao carregar nichos");
  }

  return resposta.json();
}

export async function salvarNicho(nicho, id) {
  const resposta = await fetch(
    `${API_URL}/nichos${id ? `/${id}` : ""}`,
    {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nicho),
    }
  );

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao salvar nicho");
  }

  return dados;
}

export async function excluirNicho(id) {
  const resposta = await fetch(`${API_URL}/nichos/${id}`, {
    method: "DELETE",
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao excluir nicho");
  }

  return dados;
}

// ========================================
// CIDADES
// ========================================

export async function listarCidades() {
  const resposta = await fetch(`${API_URL}/cidades`);

  if (!resposta.ok) {
    throw new Error("Erro ao carregar cidades");
  }

  return resposta.json();
}

export async function salvarCidade(cidade, id) {
  const resposta = await fetch(
    `${API_URL}/cidades${id ? `/${id}` : ""}`,
    {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cidade),
    }
  );

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao salvar cidade");
  }

  return dados;
}

export async function excluirCidade(id) {
  const resposta = await fetch(`${API_URL}/cidades/${id}`, {
    method: "DELETE",
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao excluir cidade");
  }

  return dados;
}


export async function pesquisarEmpresas(nichoId, cidadeIds) {
  const resposta = await fetch(`${API_URL}/pesquisa`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      nichoId,
      cidadeIds,
    }),
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao pesquisar empresas");
  }

  return dados;
}

// ========================================
// CONTROLE E FINANCEIRO DA IA
// ========================================

// CONSULTAR CONFIGURAÇÃO DA IA
export async function obterConfiguracaoIA() {
  const resposta = await fetch(`${API_URL}/ia/configuracao`);
  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao consultar configuração da IA");
  }

  return dados;
}

// ATIVAR OU DESATIVAR IA
export async function alterarEstadoIA(ativa) {
  const resposta = await fetch(`${API_URL}/ia/estado`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ativa }),
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao alterar estado da IA");
  }

  return dados;
}

// CONSULTAR CONSUMO E ORÇAMENTO
export async function obterConsumoIA() {
  const resposta = await fetch(`${API_URL}/ia/consumo`);
  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro ao consultar consumo da IA");
  }

  return dados;
}



// CONSULTAR RESERVAS PENDENTES DA IA
export async function obterReservasPendentesIA() {
  const resposta = await fetch(`${API_URL}/ia/reservas-pendentes`);
  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(
      dados.erro || "Erro ao consultar reservas pendentes da IA"
    );
  }

  return dados;
}

// CONSULTAR HISTÓRICO DE CONSUMO DA IA
export async function obterHistoricoIA() {
  const resposta = await fetch(`${API_URL}/ia/historico`);
  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(
      dados.erro || "Erro ao consultar histórico da IA"
    );
  }

  return dados;
}
