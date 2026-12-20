import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  MapPin,
  BriefcaseBusiness,
  CheckCircle2,
  Circle,
  Sparkles,
} from "lucide-react";

import {
  listarNichos,
  salvarNicho,
  excluirNicho,
  listarCidades,
  salvarCidade,
  excluirCidade,
  obterConfiguracaoIA,
  alterarEstadoIA,
  obterConsumoIA,
  obterReservasPendentesIA,
  obterHistoricoIA,
} from "./services/api";

export default function ConfiguracoesProspeccao() {
  const [aba, setAba] = useState("nichos");

  const [nichos, setNichos] = useState([]);
  const [cidades, setCidades] = useState([]);

  const [editandoNicho, setEditandoNicho] = useState(null);
  const [editandoCidade, setEditandoCidade] = useState(null);

  const [nomeNicho, setNomeNicho] = useState("");
  const [descricaoNicho, setDescricaoNicho] = useState("");

  const [nomeCidade, setNomeCidade] = useState("");
  const [estadoCidade, setEstadoCidade] = useState("SC");

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // CONTROLE DA INTELIGÊNCIA ARTIFICIAL
  const [configuracaoIA, setConfiguracaoIA] = useState(null);
  const [consumoIA, setConsumoIA] = useState(null);
  const [reservasPendentes, setReservasPendentes] = useState([]);
  const [historicoIA, setHistoricoIA] = useState([]);

  const [carregandoIA, setCarregandoIA] = useState(false);
  const [alterandoIA, setAlterandoIA] = useState(false);

  async function carregarDados() {
    setCarregando(true);
    setErro("");

    try {
      const [dadosNichos, dadosCidades] = await Promise.all([
        listarNichos(),
        listarCidades(),
      ]);

      setNichos(dadosNichos);
      setCidades(dadosCidades);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  async function carregarDadosIA() {
    setCarregandoIA(true);

    try {
      const [configuracao, consumo, reservas, historico] = await Promise.all([
        obterConfiguracaoIA(),
        obterConsumoIA(),
        obterReservasPendentesIA(),
        obterHistoricoIA(),
      ]);

      setConfiguracaoIA(configuracao);
      setConsumoIA(consumo);
      setReservasPendentes(reservas);
      setHistoricoIA(historico);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregandoIA(false);
    }
  }

  async function alternarIA() {
    if (!configuracaoIA || alterandoIA) return;

    const novoEstado = !configuracaoIA.ativa;

    setAlterandoIA(true);
    setErro("");

    try {
      await alterarEstadoIA(novoEstado);
    } catch (e) {
      setErro(e.message);
    } finally {
      await carregarDadosIA();
      setAlterandoIA(false);
    }
  }

  useEffect(() => {
    carregarDados();
    carregarDadosIA();
  }, []);

  useEffect(() => {
    const intervalo = setInterval(async () => {
      try {
        const reservas = await obterReservasPendentesIA();
        setReservasPendentes(reservas);
      } catch (erro) {
        console.error("Erro ao atualizar reservas pendentes:", erro);
      }
    }, 30000);

    return () => clearInterval(intervalo);
  }, []);

  function limparFormulario() {
    setEditandoNicho(null);
    setEditandoCidade(null);
    setNomeNicho("");
    setDescricaoNicho("");
    setNomeCidade("");
    setEstadoCidade("SC");
    setErro("");
  }

  async function enviarNicho(e) {
    e.preventDefault();
    setErro("");

    try {
      await salvarNicho(
        {
          nome: nomeNicho.trim(),
          descricao: descricaoNicho.trim(),
          ativo: true,
        },
        editandoNicho,
      );

      limparFormulario();
      await carregarDados();
    } catch (e) {
      setErro(e.message);
    }
  }

  function prepararEdicaoNicho(nicho) {
    setEditandoNicho(nicho.id);
    setNomeNicho(nicho.nome);
    setDescricaoNicho(nicho.descricao || "");
    setErro("");
  }

  async function alternarNicho(nicho) {
    try {
      await salvarNicho(
        {
          nome: nicho.nome,
          descricao: nicho.descricao || "",
          ativo: !nicho.ativo,
        },
        nicho.id,
      );

      await carregarDados();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function removerNicho(nicho) {
    if (!confirm(`Deseja excluir o nicho "${nicho.nome}"?`)) return;

    try {
      await excluirNicho(nicho.id);
      await carregarDados();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function enviarCidade(e) {
    e.preventDefault();
    setErro("");

    try {
      await salvarCidade(
        {
          nome: nomeCidade.trim(),
          estado: estadoCidade.trim().toUpperCase(),
          ativo: true,
        },
        editandoCidade,
      );

      limparFormulario();
      await carregarDados();
    } catch (e) {
      setErro(e.message);
    }
  }

  function prepararEdicaoCidade(cidade) {
    setEditandoCidade(cidade.id);
    setNomeCidade(cidade.nome);
    setEstadoCidade(cidade.estado || "SC");
    setErro("");
  }

  async function alternarCidade(cidade) {
    try {
      await salvarCidade(
        {
          nome: cidade.nome,
          estado: cidade.estado || "SC",
          ativo: !cidade.ativo,
        },
        cidade.id,
      );

      await carregarDados();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function removerCidade(cidade) {
    if (!confirm(`Deseja excluir a cidade "${cidade.nome}"?`)) return;

    try {
      await excluirCidade(cidade.id);
      await carregarDados();
    } catch (e) {
      setErro(e.message);
    }
  }

  const listaAtual =
    aba === "nichos" ? nichos : aba === "cidades" ? cidades : [];

  const ativos = listaAtual.filter((item) => item.ativo).length;

  return (
    <section className="config-prospeccao">
      {aba !== "ia" && (
        <div className="config-resumo">
          <div className="config-resumo-card">
            <span>
              {aba === "nichos" ? "TOTAL DE NICHOS" : "TOTAL DE CIDADES"}
            </span>
            <strong>{listaAtual.length}</strong>
          </div>

          <div className="config-resumo-card">
            <span>ITENS ATIVOS</span>
            <strong>{ativos}</strong>
          </div>

          <div className="config-resumo-card">
            <span>ITENS INATIVOS</span>
            <strong>{listaAtual.length - ativos}</strong>
          </div>
        </div>
      )}

      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Configurações de prospecção</h2>
            <p>
              Defina quais segmentos e cidades poderão ser usados nas pesquisas.
            </p>
          </div>
          <BriefcaseBusiness size={21} />
        </div>

        <div className="config-abas">
          <button
            type="button"
            className={aba === "nichos" ? "active" : ""}
            onClick={() => {
              setAba("nichos");
              limparFormulario();
            }}
          >
            <BriefcaseBusiness size={17} /> Nichos
          </button>

          <button
            type="button"
            className={aba === "cidades" ? "active" : ""}
            onClick={() => {
              setAba("cidades");
              limparFormulario();
            }}
          >
            <MapPin size={17} /> Cidades
          </button>
          <button
            type="button"
            className={aba === "ia" ? "active" : ""}
            onClick={() => {
              setAba("ia");
              limparFormulario();
              carregarDadosIA();
            }}
          >
            <Sparkles size={17} /> Inteligência Artificial
          </button>
        </div>

        {erro && <div className="error">{erro}</div>}

        {aba === "nichos" ? (
          <>
            <form className="config-formulario" onSubmit={enviarNicho}>
              <h3>{editandoNicho ? "Editar nicho" : "Adicionar novo nicho"}</h3>

              <label>
                Nome do nicho *
                <input
                  required
                  maxLength="100"
                  placeholder="Ex: Clínicas veterinárias"
                  value={nomeNicho}
                  onChange={(e) => setNomeNicho(e.target.value)}
                />
              </label>

              <label>
                Descrição
                <input
                  placeholder="Descrição opcional do segmento"
                  value={descricaoNicho}
                  onChange={(e) => setDescricaoNicho(e.target.value)}
                />
              </label>

              <div className="config-form-acoes">
                <button className="primary">
                  <Plus size={16} />
                  {editandoNicho ? "Salvar alterações" : "Adicionar nicho"}
                </button>

                {editandoNicho && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={limparFormulario}
                  >
                    <X size={16} /> Cancelar
                  </button>
                )}
              </div>
            </form>

            <div className="config-lista">
              <div className="config-lista-titulo">
                <h3>Nichos cadastrados</h3>
                <span>{nichos.length} registros</span>
              </div>

              {carregando ? (
                <div className="empty">Carregando nichos...</div>
              ) : nichos.length === 0 ? (
                <div className="empty">Nenhum nicho cadastrado.</div>
              ) : (
                nichos.map((nicho) => (
                  <article
                    className={`config-item ${!nicho.ativo ? "inativo" : ""}`}
                    key={nicho.id}
                  >
                    <div className="config-item-icone">
                      <BriefcaseBusiness size={19} />
                    </div>

                    <div className="config-item-info">
                      <strong>{nicho.nome}</strong>
                      <span>{nicho.descricao || "Sem descrição"}</span>
                      <small>{nicho.ativo ? "Ativo" : "Inativo"}</small>
                    </div>

                    <div className="config-item-acoes">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => prepararEdicaoNicho(nicho)}
                        title="Editar"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => alternarNicho(nicho)}
                        title={nicho.ativo ? "Desativar" : "Ativar"}
                      >
                        {nicho.ativo ? (
                          <CheckCircle2 size={17} />
                        ) : (
                          <Circle size={17} />
                        )}
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => removerNicho(nicho)}
                        title="Excluir"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </>
        ) : aba === "cidades" ? (
          <>
            <form className="config-formulario" onSubmit={enviarCidade}>
              <h3>
                {editandoCidade ? "Editar cidade" : "Adicionar nova cidade"}
              </h3>

              <label>
                Nome da cidade *
                <input
                  required
                  maxLength="100"
                  placeholder="Ex: Itajaí"
                  value={nomeCidade}
                  onChange={(e) => setNomeCidade(e.target.value)}
                />
              </label>

              <label>
                Estado *
                <input
                  required
                  maxLength="2"
                  value={estadoCidade}
                  onChange={(e) =>
                    setEstadoCidade(e.target.value.toUpperCase())
                  }
                />
              </label>

              <div className="config-form-acoes">
                <button className="primary">
                  <Plus size={16} />
                  {editandoCidade ? "Salvar alterações" : "Adicionar cidade"}
                </button>

                {editandoCidade && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={limparFormulario}
                  >
                    <X size={16} /> Cancelar
                  </button>
                )}
              </div>
            </form>

            <div className="config-lista">
              <div className="config-lista-titulo">
                <h3>Cidades cadastradas</h3>
                <span>{cidades.length} registros</span>
              </div>

              {carregando ? (
                <div className="empty">Carregando cidades...</div>
              ) : cidades.length === 0 ? (
                <div className="empty">Nenhuma cidade cadastrada.</div>
              ) : (
                cidades.map((cidade) => (
                  <article
                    className={`config-item ${!cidade.ativo ? "inativo" : ""}`}
                    key={cidade.id}
                  >
                    <div className="config-item-icone">
                      <MapPin size={19} />
                    </div>

                    <div className="config-item-info">
                      <strong>
                        {cidade.nome} - {cidade.estado}
                      </strong>
                      <small>{cidade.ativo ? "Ativa" : "Inativa"}</small>
                    </div>

                    <div className="config-item-acoes">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => prepararEdicaoCidade(cidade)}
                        title="Editar"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => alternarCidade(cidade)}
                        title={cidade.ativo ? "Desativar" : "Ativar"}
                      >
                        {cidade.ativo ? (
                          <CheckCircle2 size={17} />
                        ) : (
                          <Circle size={17} />
                        )}
                      </button>

                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => removerCidade(cidade)}
                        title="Excluir"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="ia-painel">
            <h3>Controle da Inteligência Artificial</h3>

            {carregandoIA || !consumoIA || !configuracaoIA ? (
              <p>Carregando informações da IA...</p>
            ) : (
              <>
                <p>
                  Estado:{" "}
                  <strong>
                    {configuracaoIA.ativa ? "Ativada" : "Desativada"}
                  </strong>
                </p>

                <button
                  type="button"
                  className={configuracaoIA.ativa ? "secondary" : "primary"}
                  onClick={alternarIA}
                  disabled={alterandoIA}
                >
                  {alterandoIA
                    ? "Atualizando..."
                    : configuracaoIA.ativa
                      ? "Desativar IA"
                      : "Ativar IA"}
                </button>

                <div className="ia-resumo">
                  <p>
                    Orçamento inicial: US${" "}
                    {consumoIA.orcamentoInicial.toFixed(2)}
                  </p>
                  <p>Custo acumulado: US$ {consumoIA.custoTotal.toFixed(6)}</p>
                  <p>
                    Limite de alerta: US$ {consumoIA.limiteAlerta.toFixed(2)}
                  </p>
                  <p>
                    Saldo estimado: US$ {consumoIA.saldoEstimado.toFixed(6)}
                  </p>
                  <p>Análises realizadas: {consumoIA.analises}</p>
                  <p>Tokens de entrada: {consumoIA.tokensEntrada}</p>
                  <p>Tokens de saída: {consumoIA.tokensSaida}</p>
                </div>

                <div className="ia-reservas">
                  <hr />
                  <h4>Reservas pendentes</h4>

                  <p>Quantidade: {reservasPendentes.length}</p>

                  <p className="ia-valor-reservado">
                    Valor reservado: US${" "}
                    {reservasPendentes
                      .reduce(
                        (total, reserva) => total + Number(reserva.custo_usd),
                        0,
                      )
                      .toFixed(6)}
                  </p>
                </div>

                <div className="ia-reservas">
                  {reservasPendentes.length === 0 ? (
                    <p>Nenhuma reserva pendente.</p>
                  ) : (
                    reservasPendentes.map((reserva) => {
                      const segundos = Number(reserva.segundos_pendente);
                      const minutos = Math.floor(segundos / 60);

                      let situacao = "Normal";
                      let classeSituacao = "reserva-normal";

                      if (segundos >= 900) {
                        situacao = "Verificação necessária";
                        classeSituacao = "reserva-critica";
                      } else if (segundos >= 300) {
                        situacao = "Atenção";
                        classeSituacao = "reserva-atencao";
                      }

                      return (
                        <div className="ia-reserva-item" key={reserva.id}>
                          <strong>Reserva #{reserva.id}</strong>

                          <p>Modelo: {reserva.modelo}</p>

                          <p>Tipo: {reserva.tipo_analise}</p>

                          <p>
                            Valor: US$ {Number(reserva.custo_usd).toFixed(6)}
                          </p>

                          <p>Tempo pendente: {minutos} min</p>

                          <p className={`reserva-situacao ${classeSituacao}`}>
                            Situação: {situacao}
                          </p>

                          <small>
                            Criada em:{" "}
                            {new Date(reserva.criado_em).toLocaleString(
                              "pt-BR",
                            )}
                          </small>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="ia-historico">
                  <hr />

                  <h4>Histórico de consumo</h4>

                  {historicoIA.length === 0 ? (
                    <p>Nenhum registro de consumo encontrado.</p>
                  ) : (
                    historicoIA.map((registro) => (
                      <div className="ia-historico-item" key={registro.id}>
                        <strong>Registro #{registro.id}</strong>

                        <p>Modelo: {registro.modelo}</p>

                        <p>Tipo: {registro.tipo_analise}</p>

                        <p>
                          Status:{" "}
                          <strong
                            className={`historico-status ${registro.status.toLowerCase()}`}
                          >
                            {registro.status}
                          </strong>
                        </p>

                        <p>
                          Custo: US$ {Number(registro.custo_usd).toFixed(6)}
                        </p>

                        <p>Tokens de entrada: {registro.tokens_entrada}</p>

                        <p>Tokens de saída: {registro.tokens_saida}</p>

                        <small>
                          Data:{" "}
                          {new Date(registro.criado_em).toLocaleString("pt-BR")}
                        </small>

                        {registro.motivo_cancelamento && (
                          <p>
                            Motivo do cancelamento:{" "}
                            {registro.motivo_cancelamento}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {consumoIA.alertaSaldoBaixo && (
                  <p className="ia-alerta">
                    Atenção! Seu saldo está baixo. Saldo disponível: US${" "}
                    {consumoIA.saldoEstimado.toFixed(2)}
                    Limite de alerta: US$ {consumoIA.limiteAlerta.toFixed(2)}
                  </p>
                )}

                <a
                  href="https://platform.openai.com/usage"
                  target="_blank"
                  rel="noreferrer"
                >
                  Consultar consumo oficial da OpenAI
                </a>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
