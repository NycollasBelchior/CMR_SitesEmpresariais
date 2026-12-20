import { useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  MapPin,
  RefreshCw,
  Check,
  XCircle,
  Search,
  Plus,
  Users,
  Target,
  Globe,
  Pencil,
  Trash2,
  X,
  BriefcaseBusiness,
  History,
  MessageCircle,
  Phone,
  Mail,
  CalendarDays,
  CheckCircle2,
  Clock,
  ListTodo,
  LayoutDashboard,
  CalendarClock,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";

import {
  listarSugestoes,
  analisarSugestao,
  aceitarSugestao,
  recusarSugestao,
  analisarSugestoesEmLote,
  listarClientes,
  salvarCliente,
  excluirCliente,
  listarHistorico,
  salvarHistorico,
  excluirHistorico,
  listarTarefas,
  salvarTarefa,
  excluirTarefa,
  concluirTarefa,
  listarNichos,
  listarCidades,
  pesquisarEmpresas,
} from "./services/api";

import ConfiguracoesProspeccao from "./ConfiguracoesProspeccao";

const statusDisponiveis = [
  "Novo",
  "Contatado",
  "Interessado",
  "Negociando",
  "Fechado",
  "Perdido",
];

const canaisDisponiveis = [
  "WhatsApp",
  "Telefone",
  "E-mail",
  "Reunião",
  "Outro",
];

const vazio = {
  nome: "",
  empresa: "",
  telefone: "",
  email: "",
  cidade: "",
  site: "",
  status: "Novo",
  observacoes: "",
};

export default function App() {
  const [sugestaoSelecionada, setSugestaoSelecionada] = useState(null);
  const [sidebarAberta, setSidebarAberta] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [sugestoes, setSugestoes] = useState([]);

  // PESQUISA DE EMPRESAS
  const [nichos, setNichos] = useState([]);
  const [cidades, setCidades] = useState([]);
  const [nichoSelecionado, setNichoSelecionado] = useState("");
  const [cidadesSelecionadas, setCidadesSelecionadas] = useState([]);
  const [pesquisando, setPesquisando] = useState(false);
  const [resultadoPesquisa, setResultadoPesquisa] = useState(null);
  const [erroPesquisa, setErroPesquisa] = useState("");

  const [filtroSugestao, setFiltroSugestao] = useState("Pendente");
  const [carregandoSugestoes, setCarregandoSugestoes] = useState(false);
  const [processandoSugestao, setProcessandoSugestao] = useState(null);
  const [processandoLote, setProcessandoLote] = useState(false);

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("Todos");

  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(vazio);

  const [detalhe, setDetalhe] = useState(null);
  const [abaDetalhe, setAbaDetalhe] = useState("dados");

  const [historico, setHistorico] = useState([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [canal, setCanal] = useState("WhatsApp");
  const [descricao, setDescricao] = useState("");
  const [salvandoHistorico, setSalvandoHistorico] = useState(false);

  const [pagina, setPagina] = useState("dashboard");
  const [pesquisasRealizadas, setPesquisasRealizadas] = useState([]);

  const [tarefas, setTarefas] = useState([]);
  const [carregandoTarefas, setCarregandoTarefas] = useState(false);
  const [modalTarefa, setModalTarefa] = useState(false);
  const [editandoTarefa, setEditandoTarefa] = useState(null);

  const [formTarefa, setFormTarefa] = useState({
    cliente_id: "",
    titulo: "",
    descricao: "",
    data_vencimento: "",
    status: "Pendente",
  });

  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      setClientes(await listarClientes());
      setErro("");
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  async function carregarTarefas() {
    setCarregandoTarefas(true);
    try {
      setTarefas(await listarTarefas());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregandoTarefas(false);
    }
  }

  async function carregarSugestoes(nichoId = null) {
    setCarregandoSugestoes(true);

    try {
      setSugestoes(await listarSugestoes(nichoId));
      setErro("");
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregandoSugestoes(false);
    }
  }

  async function carregarConfiguracoesPesquisa() {
    try {
      const [listaNichos, listaCidades] = await Promise.all([
        listarNichos(),
        listarCidades(),
      ]);

      setNichos(listaNichos.filter((n) => n.ativo));
      setCidades(listaCidades.filter((c) => c.ativo));
    } catch (e) {
      setErroPesquisa(e.message);
    }
  }

  async function executarPesquisa() {
    if (!nichoSelecionado || cidadesSelecionadas.length === 0) {
      setErroPesquisa("Selecione um nicho e pelo menos uma cidade.");
      return;
    }

    setPesquisando(true);
    setErroPesquisa("");
    setResultadoPesquisa(null);

    try {
      const resultado = await pesquisarEmpresas(
        Number(nichoSelecionado),
        cidadesSelecionadas.map(Number),
      );

      setResultadoPesquisa(resultado);

      await carregarSugestoes(Number(nichoSelecionado));
    } catch (e) {
      setErroPesquisa(e.message);
    } finally {
      setPesquisando(false);
    }
  }

  useEffect(() => {
    carregar();
    carregarTarefas();
    carregarConfiguracoesPesquisa();
  }, []);

  async function aprovarSugestao(id) {
    if (
      !confirm(
        "Deseja aceitar esta sugestão e cadastrar a empresa como cliente?",
      )
    ) {
      return;
    }

    setProcessandoSugestao(id);
    setErro("");

    try {
      await aceitarSugestao(id);

      setSugestaoSelecionada(null);

      await Promise.all([carregarSugestoes(), carregar()]);
    } catch (e) {
      setErro(e.message);
    } finally {
      setProcessandoSugestao(null);
    }
  }

  async function rejeitarSugestao(id) {
    if (!confirm("Deseja realmente recusar esta sugestão?")) return;

    setProcessandoSugestao(id);
    setErro("");

    try {
      await recusarSugestao(id);

      setSugestaoSelecionada(null);

      await carregarSugestoes();
    } catch (e) {
      setErro(e.message);
    } finally {
      setProcessandoSugestao(null);
    }
  }

  async function analisarEmpresaIA(id) {
    setProcessandoSugestao(id);
    setErro("");

    try {
      await analisarSugestao(id);

      const atualizadas = await listarSugestoes();
      setSugestoes(atualizadas);

      const sugestaoAtualizada = atualizadas.find((s) => s.id === id);

      if (sugestaoAtualizada) {
        setSugestaoSelecionada(sugestaoAtualizada);
      }

      alert("Análise concluída com sucesso!");
    } catch (e) {
      setErro(e.message);
    } finally {
      setProcessandoSugestao(null);
    }
  }

  async function analisarEmpresasEmLote() {
    if (processandoLote) return;

    setProcessandoLote(true);
    setErro("");

    try {
      const resultado = await analisarSugestoesEmLote();

      await carregarSugestoes();

      alert(
        `Análise em lote concluída!\n\n` +
          `Empresas analisadas: ${resultado.analisadas}\n` +
          `Falhas: ${resultado.falhas}`,
      );
    } catch (e) {
      if (e.message.includes("desativada")) {
        setErro(
          "A inteligência artificial está desativada. Ative-a somente após configurar os limites de gastos com seus responsáveis.",
        );
      } else {
        setErro(e.message);
      }
    } finally {
      setProcessandoLote(false);
    }
  }

  const sugestoesFiltradas = sugestoes.filter(
    (s) => filtroSugestao === "Todas" || s.status === filtroSugestao,
  );

  const totalPendentes = sugestoes.filter(
    (s) => s.status === "Pendente",
  ).length;

  function abrirNovaTarefa(clienteId = "") {
    setEditandoTarefa(null);
    setFormTarefa({
      cliente_id: clienteId ? String(clienteId) : "",
      titulo: "",
      descricao: "",
      data_vencimento: "",
      status: "Pendente",
    });
    setErro("");
    setModalTarefa(true);
  }

  function abrirEditarTarefa(tarefa) {
    setEditandoTarefa(tarefa.id);
    setFormTarefa({
      cliente_id: String(tarefa.cliente_id),
      titulo: tarefa.titulo || "",
      descricao: tarefa.descricao || "",
      data_vencimento: String(tarefa.data_vencimento).slice(0, 10),
      status: tarefa.status || "Pendente",
    });
    setErro("");
    setModalTarefa(true);
  }

  async function enviarTarefa(e) {
    e.preventDefault();

    try {
      await salvarTarefa(
        {
          ...formTarefa,
          cliente_id: Number(formTarefa.cliente_id),
        },
        editandoTarefa,
      );

      setModalTarefa(false);
      await carregarTarefas();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function alternarTarefa(tarefa) {
    try {
      await concluirTarefa(tarefa);
      await carregarTarefas();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function removerTarefa(id) {
    if (!confirm("Deseja excluir esta tarefa?")) return;

    try {
      await excluirTarefa(id);
      await carregarTarefas();
    } catch (e) {
      setErro(e.message);
    }
  }

  function formatarVencimento(data) {
    if (!data) return "Sem data";

    const [ano, mes, dia] = String(data).slice(0, 10).split("-");
    return `${dia}/${mes}/${ano}`;
  }

  function tarefaVencida(tarefa) {
    if (tarefa.status === "Concluída") return false;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const vencimento = new Date(
      `${String(tarefa.data_vencimento).slice(0, 10)}T00:00:00`,
    );

    return vencimento < hoje;
  }

  const tarefasPendentes = tarefas.filter((t) => t.status !== "Concluída");

  const tarefasAtrasadas = tarefasPendentes.filter(tarefaVencida);

  const tarefasConcluidas = tarefas.filter((t) => t.status === "Concluída");

  const proximasTarefas = [...tarefasPendentes]
    .filter((t) => !tarefaVencida(t))
    .sort((a, b) =>
      String(a.data_vencimento).localeCompare(String(b.data_vencimento)),
    )
    .slice(0, 5);

  const clientesPorStatus = statusDisponiveis.map((status) => ({
    status,
    total: clientes.filter((c) => c.status === status).length,
  }));

  const maiorStatus = Math.max(
    ...clientesPorStatus.map((item) => item.total),
    1,
  );

  const oportunidadesAtivas = clientes.filter((c) =>
    ["Interessado", "Negociando"].includes(c.status),
  ).length;

  const filtrados = useMemo(() => {
    return clientes.filter((c) => {
      const correspondeBusca = [c.nome, c.empresa, c.cidade, c.telefone].some(
        (v) => (v || "").toLowerCase().includes(busca.toLowerCase()),
      );

      const correspondeStatus =
        filtroStatus === "Todos" || c.status === filtroStatus;

      return correspondeBusca && correspondeStatus;
    });
  }, [clientes, busca, filtroStatus]);

  function abrirNovo() {
    setEditando(null);
    setForm(vazio);
    setErro("");
    setModal(true);
  }

  function abrirEditar(cliente) {
    setEditando(cliente.id);
    setForm({ ...vazio, ...cliente });
    setErro("");
    setModal(true);
  }

  function abrirDetalhes(cliente) {
    setDetalhe(cliente);
    setAbaDetalhe("dados");
    setHistorico([]);
    setDescricao("");
    setCanal("WhatsApp");
    setErro("");
  }

  async function carregarHistorico(clienteId) {
    setCarregandoHistorico(true);
    setErro("");

    try {
      setHistorico(await listarHistorico(clienteId));
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregandoHistorico(false);
    }
  }

  async function mudarAba(aba) {
    setAbaDetalhe(aba);

    if (aba === "historico" && detalhe) {
      await carregarHistorico(detalhe.id);
    }
  }

  async function enviar(e) {
    e.preventDefault();

    try {
      await salvarCliente(form, editando);
      setModal(false);
      await carregar();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function remover(id) {
    if (!confirm("Deseja excluir este cliente?")) return;

    try {
      await excluirCliente(id);
      await carregar();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function registrarContato(e) {
    e.preventDefault();

    if (!descricao.trim()) {
      setErro("Escreva uma descrição para o contato.");
      return;
    }

    setSalvandoHistorico(true);
    setErro("");

    try {
      await salvarHistorico(detalhe.id, {
        canal,
        descricao: descricao.trim(),
      });

      setDescricao("");
      await carregarHistorico(detalhe.id);
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvandoHistorico(false);
    }
  }

  async function removerRegistro(historicoId) {
    if (!confirm("Deseja excluir este registro do histórico?")) return;

    try {
      await excluirHistorico(detalhe.id, historicoId);
      await carregarHistorico(detalhe.id);
    } catch (e) {
      setErro(e.message);
    }
  }

  function formatarData(data) {
    return new Date(data).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function abrirWhatsApp(telefone) {
    const numero = String(telefone || "").replace(/\D/g, "");

    if (!numero) return;

    const numeroCompleto = numero.startsWith("55") ? numero : `55${numero}`;

    window.open(
      `https://wa.me/${numeroCompleto}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <div className="app">
      <button
  type="button"
  className="mobile-menu-toggle"
  onClick={() => setSidebarAberta(!sidebarAberta)}
  aria-label="Abrir ou fechar menu"
>
  {sidebarAberta ? "×" : "☰"}
</button>

{sidebarAberta && (
  <div
    className="sidebar-overlay"
    onClick={() => setSidebarAberta(false)}
  />
)}

      <aside
        className={`sidebar ${sidebarAberta ? "sidebar-aberta" : "sidebar-fechada"}`}
      >
        <div className="brand">
          <span className="brand-mark">N</span>

          <div>
            <strong>NYCK</strong>
            <small>CRM COMERCIAL</small>
          </div>

          <button
            type="button"
            className="sidebar-toggle"
            onClick={() => setSidebarAberta(!sidebarAberta)}
            aria-label="Abrir ou fechar menu"
          >
            {sidebarAberta ? "×" : "☰"}
          </button>
        </div>

        <div className="nav-label">MENU PRINCIPAL</div>

        <button
          type="button"
          title="Dashboard"
          className={`nav-item ${pagina === "dashboard" ? "active" : ""}`}
          onClick={() => {
            setPagina("dashboard");
            setSidebarAberta(false);
          }}
        >
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          title="Clientes"
          className={`nav-item ${pagina === "clientes" ? "active" : ""}`}
          onClick={() => {
            setPagina("clientes");
            setSidebarAberta(false);
          }}
        >
          <Users size={18} />
          <span>Clientes</span>
        </button>

        <button
          type="button"
          title="Tarefas"
          className={`nav-item ${pagina === "tarefas" ? "active" : ""}`}
          onClick={() => {
            setPagina("tarefas");
            carregarTarefas();
            setSidebarAberta(false);
          }}
        >
          <ListTodo size={18} />
          <span>Tarefas</span>
        </button>

        <button
          type="button"
          title="Prospecção"
          className={`nav-item ${pagina === "prospeccao" ? "active" : ""}`}
          onClick={() => {
            setPagina("prospeccao");
            carregarSugestoes();
            setSidebarAberta(false);
          }}
        >
          <Target size={18} />
          <span>Prospecção</span>
          {totalPendentes > 0 && (
            <span className="nav-count">{totalPendentes}</span>
          )}
        </button>

        <button
          type="button"
          title="Pesquisa de empresas"
          className={`nav-item ${pagina === "pesquisa" ? "active" : ""}`}
          onClick={() => {
            setPagina("pesquisa");
            setSidebarAberta(false);
          }}
        >
          <Globe size={18} />
          <span>Pesquisa de empresas</span>
        </button>

        <div className="sidebar-bottom">
          CRM NYCK <span>•</span> VERSÃO INICIAL
        </div>

        <button
          type="button"
          title="Configurações"
          className={`nav-item ${pagina === "configuracoes" ? "active" : ""}`}
          onClick={() => {
            setPagina("configuracoes");
            setSidebarAberta(false);
          }}
        >
          <BriefcaseBusiness size={18} />
          <span>Configurações</span>
        </button>
      </aside>

      <main className="main">
        <header>
          <div>
            <span className="eyebrow">CENTRAL COMERCIAL</span>

            <h1>
              {pagina === "dashboard"
                ? "Visão geral"
                : pagina === "clientes"
                  ? "Clientes"
                  : pagina === "tarefas"
                    ? "Tarefas e retornos"
                    : pagina === "configuracoes"
                      ? "Configurações de Prospecção"
                      : pagina === "pesquisa"
                        ? "Pesquisa de empresas"
                        : "Central de Prospecção"}
            </h1>

            <p>
              {pagina === "dashboard"
                ? "Acompanhe seus resultados e próximos passos comerciais."
                : pagina === "clientes"
                  ? "Organize empresas e acompanhe suas oportunidades."
                  : pagina === "tarefas"
                    ? "Organize seus próximos contatos e não perca retornos."
                    : pagina === "configuracoes"
                      ? "Gerencie os nichos e cidades utilizados nas pesquisas."
                      : "Analise empresas encontradas e aprove as melhores oportunidades."}
            </p>
          </div>

          {pagina === "clientes" ? (
            <button className="primary" onClick={abrirNovo}>
              <Plus size={18} /> Novo cliente
            </button>
          ) : pagina === "tarefas" || pagina === "dashboard" ? (
            <button className="primary" onClick={() => abrirNovaTarefa()}>
              <Plus size={18} />
              {pagina === "dashboard" ? "Novo retorno" : "Nova tarefa"}
            </button>
          ) : (
            <button
              className="primary"
              onClick={() => carregarSugestoes()}
              disabled={carregandoSugestoes}
            >
              <RefreshCw size={17} /> Atualizar sugestões
            </button>
          )}
        </header>

        {erro && !detalhe && !modal && !modalTarefa && (
          <div className="error">{erro}</div>
        )}

        {/* DASHBOARD */}
        {pagina === "dashboard" && (
          <section className="dashboard">
            <div className="dashboard-stats">
              <div className="stat">
                <span>CLIENTES CADASTRADOS</span>
                <strong>{clientes.length}</strong>
                <Users />
              </div>

              <div className="stat">
                <span>OPORTUNIDADES ATIVAS</span>
                <strong>{oportunidadesAtivas}</strong>
                <TrendingUp />
              </div>

              <div className="stat">
                <span>TAREFAS PENDENTES</span>
                <strong>{tarefasPendentes.length}</strong>
                <ListTodo />
              </div>

              <div className="stat dashboard-stat-alerta">
                <span>TAREFAS ATRASADAS</span>
                <strong>{tarefasAtrasadas.length}</strong>
                <AlertTriangle />
              </div>

              <div className="stat">
                <span>TAREFAS CONCLUÍDAS</span>
                <strong>{tarefasConcluidas.length}</strong>
                <CheckCircle2 />
              </div>

              <div className="stat">
                <span>EMPRESAS COM SITE</span>
                <strong>{clientes.filter((c) => c.site).length}</strong>
                <Globe />
              </div>
            </div>

            <div className="dashboard-grid">
              <section className="panel dashboard-panel">
                <div className="panel-head">
                  <div>
                    <h2>Funil comercial</h2>
                    <p>Distribuição dos clientes por etapa.</p>
                  </div>
                  <Target size={20} />
                </div>

                {clientes.length === 0 ? (
                  <div className="dashboard-empty">
                    <BriefcaseBusiness size={28} />
                    <strong>Seu funil está vazio</strong>
                    <span>
                      Cadastre clientes para acompanhar suas oportunidades.
                    </span>
                    <button className="link-dourado" onClick={abrirNovo}>
                      Cadastrar primeiro cliente
                    </button>
                  </div>
                ) : (
                  <div className="funil-lista">
                    {clientesPorStatus.map((item) => (
                      <div className="funil-item" key={item.status}>
                        <div className="funil-legenda">
                          <span>{item.status}</span>
                          <strong>{item.total}</strong>
                        </div>

                        <div className="funil-trilho">
                          <div
                            className={`funil-barra funil-${item.status.toLowerCase()}`}
                            style={{
                              width: `${(item.total / maiorStatus) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  className="link-dourado"
                  onClick={() => setPagina("clientes")}
                >
                  Ver todos os clientes
                </button>
              </section>

              <section className="panel dashboard-panel">
                <div className="panel-head">
                  <div>
                    <h2>Próximos retornos</h2>
                    <p>Suas próximas tarefas agendadas.</p>
                  </div>
                  <CalendarClock size={20} />
                </div>

                {carregandoTarefas ? (
                  <div className="empty">Carregando tarefas...</div>
                ) : proximasTarefas.length === 0 ? (
                  <div className="dashboard-empty">
                    <CalendarDays size={28} />
                    <strong>Nenhum retorno agendado</strong>
                    <span>
                      Crie uma tarefa para organizar seu próximo contato.
                    </span>
                  </div>
                ) : (
                  <div className="proximas-lista">
                    {proximasTarefas.map((tarefa) => (
                      <article className="proxima-tarefa" key={tarefa.id}>
                        <div className="proxima-icone">
                          <CalendarDays size={17} />
                        </div>

                        <div className="proxima-conteudo">
                          <strong>{tarefa.titulo}</strong>
                          <span>
                            {tarefa.empresa || "Empresa não identificada"}
                          </span>
                          <small>
                            {formatarVencimento(tarefa.data_vencimento)}
                          </small>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                <button
                  className="link-dourado"
                  onClick={() => {
                    setPagina("tarefas");
                    carregarTarefas();
                  }}
                >
                  Ver todas as tarefas
                </button>
              </section>
            </div>

            {tarefasAtrasadas.length > 0 && (
              <section className="alerta-atrasos">
                <div className="alerta-icone">
                  <AlertTriangle size={21} />
                </div>

                <div>
                  <strong>
                    Você tem {tarefasAtrasadas.length} tarefa(s) atrasada(s).
                  </strong>
                  <p>
                    Revise seus retornos pendentes para não perder
                    oportunidades.
                  </p>
                </div>

                <button
                  className="link-dourado"
                  onClick={() => {
                    setPagina("tarefas");
                    carregarTarefas();
                  }}
                >
                  Revisar tarefas
                </button>
              </section>
            )}

            {carregando && (
              <div className="empty">Carregando dados do CRM...</div>
            )}
          </section>
        )}

        {/* CONFIGURAÇÕES DE PROSPECÇÃO */}
        {pagina === "configuracoes" && <ConfiguracoesProspeccao />}

        {/* CLIENTES */}
        {pagina === "clientes" && (
          <div>
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Carteira de clientes</h2>
                  <p>Pesquise e acompanhe seus contatos comerciais.</p>
                </div>

                <div className="search">
                  <Search size={16} />
                  <input
                    type="text"
                    placeholder="Buscar cliente, empresa ou cidade..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                  />
                </div>
              </div>

              <div className="filtros-status">
                {["Todos", ...statusDisponiveis].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`filtro-btn ${
                      filtroStatus === status ? "active" : ""
                    }`}
                    onClick={() => setFiltroStatus(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="resultado-filtro">
                {filtrados.length} cliente(s) encontrado(s)
              </div>

              {erro && <div className="error">{erro}</div>}

              {carregando ? (
                <div className="empty">
                  <strong>Carregando clientes...</strong>
                  <span>Aguarde um momento.</span>
                </div>
              ) : filtrados.length === 0 ? (
                <div className="empty">
                  <strong>Nenhum cliente encontrado</strong>
                  <span>
                    Cadastre uma empresa ou altere os filtros da pesquisa.
                  </span>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>EMPRESA / CONTATO</th>
                        <th>CIDADE</th>
                        <th>TELEFONE</th>
                        <th>STATUS</th>
                        <th>AÇÕES</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filtrados.map((cliente) => (
                        <tr key={cliente.id}>
                          <td>
                            <button
                              className="empresa-link"
                              type="button"
                              onClick={() => abrirDetalhes(cliente)}
                            >
                              {cliente.empresa || cliente.nome || "Sem nome"}
                            </button>
                            <small>
                              {cliente.nome || "Contato não informado"}
                            </small>
                          </td>

                          <td>{cliente.cidade || "Não informada"}</td>

                          <td>{cliente.telefone || "Sem telefone"}</td>

                          <td>
                            <span
                              className="status"
                              data-status={cliente.status}
                            >
                              {cliente.status}
                            </span>
                          </td>

                          <td>
                            <button
                              className="icon-btn"
                              type="button"
                              title="Editar cliente"
                              onClick={() => abrirEditar(cliente)}
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              className="icon-btn"
                              type="button"
                              title="Abrir WhatsApp"
                              disabled={!cliente.telefone}
                              onClick={() => abrirWhatsApp(cliente.telefone)}
                            >
                              <MessageCircle size={15} />
                            </button>

                            <button
                              className="icon-btn danger"
                              type="button"
                              title="Excluir cliente"
                              onClick={() => remover(cliente.id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PESQUISA DE EMPRESAS */}
        {pagina === "pesquisa" && (
          <section className="pesquisa-empresas">
            <section className="panel painel-pesquisa">
              <div className="panel-head">
                <div>
                  <h2>Pesquisa de empresas</h2>
                  <p>Encontre empresas em Santa Catarina para prospectar.</p>
                </div>
                <Search size={21} />
              </div>

              <div className="pesquisa-controles">
                <div className="pesquisa-campo">
                  <label htmlFor="nichoPesquisa">Nicho de mercado</label>

                  <select
                    id="nichoPesquisa"
                    value={nichoSelecionado}
                    onChange={(e) => setNichoSelecionado(e.target.value)}
                  >
                    <option value="">Selecione um nicho</option>

                    {nichos.map((nicho) => (
                      <option key={nicho.id} value={nicho.id}>
                        {nicho.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pesquisa-campo">
                  <label>Cidades para pesquisar</label>

                  <div className="pesquisa-cidades">
                    {cidades.length === 0 ? (
                      <span>Nenhuma cidade ativa cadastrada.</span>
                    ) : (
                      cidades.map((cidade) => (
                        <label className="pesquisa-cidade" key={cidade.id}>
                          <input
                            type="checkbox"
                            checked={cidadesSelecionadas.includes(
                              String(cidade.id),
                            )}
                            onChange={(e) => {
                              const id = String(cidade.id);

                              setCidadesSelecionadas((atuais) =>
                                e.target.checked
                                  ? [...atuais, id]
                                  : atuais.filter((item) => item !== id),
                              );
                            }}
                          />

                          {cidade.nome}
                        </label>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="pesquisa-acoes">
                <button
                  type="button"
                  className="secondary"
                  disabled={cidades.length === 0}
                  onClick={() =>
                    setCidadesSelecionadas(
                      cidadesSelecionadas.length === cidades.length
                        ? []
                        : cidades.map((c) => String(c.id)),
                    )
                  }
                >
                  {cidades.length > 0 &&
                  cidadesSelecionadas.length === cidades.length
                    ? "Limpar seleção"
                    : "Marcar todas"}
                </button>

                <button
                  type="button"
                  className="primary"
                  disabled={
                    pesquisando ||
                    !nichoSelecionado ||
                    cidadesSelecionadas.length === 0
                  }
                  onClick={executarPesquisa}
                >
                  <Search size={17} />
                  {pesquisando
                    ? "Pesquisando empresas..."
                    : "Pesquisar empresas"}
                </button>
              </div>

              {erroPesquisa && <div className="error">{erroPesquisa}</div>}
              {resultadoPesquisa && (
                <div className="pesquisa-resultado">
                  <h3>Resultado da pesquisa</h3>

                  <div className="pesquisa-resultado-grid">
                    <div className="pesquisa-resultado-card">
                      <strong>{resultadoPesquisa.totalEncontradas ?? 0}</strong>
                      <span>Encontradas</span>
                    </div>

                    <div className="pesquisa-resultado-card">
                      <strong>{resultadoPesquisa.novas ?? 0}</strong>
                      <span>Novas sugestões</span>
                    </div>

                    <div className="pesquisa-resultado-card">
                      <strong>{resultadoPesquisa.duplicadas ?? 0}</strong>
                      <span>Duplicadas</span>
                    </div>
                  </div>

                  <p>
                    As novas empresas foram enviadas para a fila de aprovação.
                  </p>
                </div>
              )}
            </section>
          </section>
        )}

        {/* CENTRAL DE PROSPECÇÃO */}
        {pagina === "prospeccao" && (
          <section className="prospeccao">
            <div className="dashboard-stats">
              <div className="stat">
                <span>TOTAL DE SUGESTÕES</span>
                <strong>{sugestoes.length}</strong>
                <Target />
              </div>

              <div className="stat">
                <span>AGUARDANDO APROVAÇÃO</span>
                <strong>{totalPendentes}</strong>
                <Clock />
              </div>

              <div className="stat">
                <span>EMPRESAS ACEITAS</span>
                <strong>
                  {sugestoes.filter((s) => s.status === "Aceita").length}
                </strong>
                <CheckCircle2 />
              </div>
            </div>

            {/* LISTA DE SUGESTÕES */}
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Sugestões de empresas</h2>
                  <p>
                    Avalie as empresas encontradas antes de adicioná-las à sua
                    carteira.
                  </p>
                </div>

                <button
                  type="button"
                  className="secondary"
                  onClick={analisarEmpresasEmLote}
                  disabled={processandoLote}
                >
                  <Sparkles size={17} />
                  {processandoLote
                    ? "Analisando..."
                    : "Analisar até 5 empresas"}
                </button>
              </div>

              <div className="filtros-status">
                {["Pendente", "Aceita", "Recusada", "Todas"].map((status) => (
                  <button
                    type="button"
                    key={status}
                    className={`filtro-btn ${
                      filtroSugestao === status ? "active" : ""
                    }`}
                    onClick={() => setFiltroSugestao(status)}
                  >
                    {status}
                    {status === "Pendente" ? ` (${totalPendentes})` : ""}
                  </button>
                ))}
              </div>

              {carregandoSugestoes ? (
                <div className="empty">Carregando sugestões...</div>
              ) : sugestoesFiltradas.length === 0 ? (
                <div className="dashboard-empty">
                  <Target size={30} />
                  <strong>
                    {filtroSugestao === "Pendente"
                      ? "Nenhuma sugestão aguardando aprovação"
                      : "Nenhuma sugestão encontrada"}
                  </strong>
                  <span>
                    As empresas encontradas pela pesquisa aparecerão aqui para
                    sua avaliação.
                  </span>
                </div>
              ) : (
                <div className="sugestoes-lista">
                  {sugestoesFiltradas.map((s) => (
                    <article
                      className="sugestao-card mini-card"
                      key={s.id}
                      onClick={() => setSugestaoSelecionada(s)}
                    >
                      <div className="mini-card-topo">
                        <span className="mini-card-icone">
                          <BriefcaseBusiness size={19} />
                        </span>

                        <span
                          className={`status-sugestao ${s.status.toLowerCase()}`}
                        >
                          {s.status}
                        </span>
                      </div>

                      <h3>{s.empresa}</h3>

                      <div className="mini-card-info">
                        <span>
                          <MapPin size={13} />
                          {s.cidade || "Cidade não informada"}
                        </span>

                        <span>
                          <BriefcaseBusiness size={13} />
                          {s.segmento || "Sem segmento"}
                        </span>
                      </div>

                      {s.pontuacao_ia !== null &&
                        s.pontuacao_ia !== undefined && (
                          <div className="mini-card-pontuacao">
                            <Sparkles size={13} />
                            IA: {s.pontuacao_ia}/100
                          </div>
                        )}

                      <div className="mini-card-rodape">
                        Ver detalhes
                        <span>↗</span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* MODAL DE DETALHES DA SUGESTÃO */}
            {sugestaoSelecionada && (
              <div
                className="overlay"
                onClick={() => setSugestaoSelecionada(null)}
              >
                <div
                  className="modal detalhe-modal"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="modal-head">
                    <div>
                      <span className="eyebrow">FICHA DA EMPRESA</span>
                      <h2>{sugestaoSelecionada.empresa}</h2>
                      <p>
                        {sugestaoSelecionada.nome || "Contato não informado"}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setSugestaoSelecionada(null)}
                    >
                      <X />
                    </button>
                  </div>

                  <span
                    className={`status-sugestao ${sugestaoSelecionada.status.toLowerCase()}`}
                  >
                    {sugestaoSelecionada.status}
                  </span>

                  <div className="dados-cliente">
                    <div className="dado">
                      <span>CIDADE</span>
                      <strong>
                        {sugestaoSelecionada.cidade || "Não informada"}
                      </strong>
                    </div>

                    <div className="dado">
                      <span>SEGMENTO</span>
                      <strong>
                        {sugestaoSelecionada.segmento || "Não informado"}
                      </strong>
                    </div>

                    <div className="dado">
                      <span>TELEFONE</span>
                      <strong>
                        {sugestaoSelecionada.telefone || "Não informado"}
                      </strong>
                    </div>

                    <div className="dado">
                      <span>E-MAIL</span>
                      <strong>
                        {sugestaoSelecionada.email || "Não informado"}
                      </strong>
                    </div>

                    <div className="dado">
                      <span>SITE</span>
                      <strong>
                        {sugestaoSelecionada.site || "Não identificado"}
                      </strong>
                    </div>

                    <div className="dado">
                      <span>INSTAGRAM</span>
                      <strong>
                        {sugestaoSelecionada.instagram || "Não informado"}
                      </strong>
                    </div>

                    <div className="dado">
                      <span>POTENCIAL</span>
                      <strong>
                        {sugestaoSelecionada.potencial || "Não avaliado"}
                      </strong>
                    </div>

                    <div className="dado">
                      <span>ORIGEM</span>
                      <strong>
                        {sugestaoSelecionada.origem || "Não informada"}
                      </strong>
                    </div>
                  </div>

                  {sugestaoSelecionada.motivo_recomendacao && (
                    <div className="sugestao-motivo">
                      <strong>POR QUE FOI RECOMENDADA?</strong>
                      <p>{sugestaoSelecionada.motivo_recomendacao}</p>
                    </div>
                  )}

                  {sugestaoSelecionada.pontuacao_ia != null && (
                    <div className="sugestao-motivo">
                      <strong>ANÁLISE DA INTELIGÊNCIA ARTIFICIAL</strong>
                      <p>Pontuação: {sugestaoSelecionada.pontuacao_ia}/100</p>
                      <p>
                        Recomendação:{" "}
                        {sugestaoSelecionada.recomendacao_ia || "Não definida"}
                      </p>
                      <p>{sugestaoSelecionada.resumo_ia}</p>

                      {sugestaoSelecionada.oportunidades_ia?.length > 0 && (
                        <>
                          <strong>Oportunidades</strong>
                          <ul>
                            {sugestaoSelecionada.oportunidades_ia.map(
                              (item, i) => (
                                <li key={i}>{item}</li>
                              ),
                            )}
                          </ul>
                        </>
                      )}

                      {sugestaoSelecionada.riscos_ia?.length > 0 && (
                        <>
                          <strong>Riscos</strong>
                          <ul>
                            {sugestaoSelecionada.riscos_ia.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  )}

                  {sugestaoSelecionada.status === "Pendente" && (
                    <div className="sugestao-acoes">
                      <button
                        type="button"
                        className="primary"
                        disabled={
                          processandoSugestao === sugestaoSelecionada.id
                        }
                        onClick={() => aprovarSugestao(sugestaoSelecionada.id)}
                      >
                        <Check size={16} />
                        Aceitar empresa
                      </button>

                      <button
                        type="button"
                        className="secondary"
                        disabled={
                          processandoSugestao === sugestaoSelecionada.id
                        }
                        onClick={() => rejeitarSugestao(sugestaoSelecionada.id)}
                      >
                        <XCircle size={16} />
                        Recusar
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    className="secondary"
                    disabled={processandoSugestao === sugestaoSelecionada.id}
                    onClick={() => analisarEmpresaIA(sugestaoSelecionada.id)}
                  >
                    <Sparkles size={16} />
                    Analisar com IA
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAREFAS */}
        {pagina === "tarefas" && (
          <section className="panel tarefas-painel">
            <div className="panel-head">
              <div>
                <h2>Agenda de tarefas</h2>
                <p>
                  {tarefasPendentes.length} pendentes ·{" "}
                  {tarefasConcluidas.length} concluídas
                </p>
              </div>
            </div>

            {carregandoTarefas ? (
              <div className="empty">Carregando tarefas...</div>
            ) : tarefas.length === 0 ? (
              <div className="empty">
                <ListTodo size={30} />
                <strong>Nenhuma tarefa cadastrada</strong>
                <span>
                  Crie uma tarefa para lembrar do próximo contato com uma
                  empresa.
                </span>
              </div>
            ) : (
              <div className="tarefas-lista">
                {tarefas.map((tarefa) => (
                  <article
                    className={`tarefa-card ${
                      tarefa.status === "Concluída" ? "tarefa-concluida" : ""
                    }`}
                    key={tarefa.id}
                  >
                    <button
                      type="button"
                      className="tarefa-check"
                      onClick={() => alternarTarefa(tarefa)}
                      title={
                        tarefa.status === "Concluída"
                          ? "Reabrir tarefa"
                          : "Concluir tarefa"
                      }
                    >
                      {tarefa.status === "Concluída" ? (
                        <CheckCircle2 />
                      ) : (
                        <span />
                      )}
                    </button>

                    <div className="tarefa-conteudo">
                      <div className="tarefa-titulo-linha">
                        <strong>{tarefa.titulo}</strong>
                        <span
                          className={`tarefa-status ${
                            tarefa.status === "Concluída"
                              ? "concluida"
                              : tarefaVencida(tarefa)
                                ? "vencida"
                                : "pendente"
                          }`}
                        >
                          {tarefa.status === "Concluída"
                            ? "Concluída"
                            : tarefaVencida(tarefa)
                              ? "Atrasada"
                              : "Pendente"}
                        </span>
                      </div>

                      <span className="tarefa-empresa">
                        {tarefa.empresa || "Empresa não identificada"}
                      </span>

                      {tarefa.descricao && <p>{tarefa.descricao}</p>}

                      <span className="tarefa-data">
                        <Clock size={14} /> Vencimento:{" "}
                        {formatarVencimento(tarefa.data_vencimento)}
                      </span>
                    </div>

                    <div className="tarefa-acoes">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => abrirEditarTarefa(tarefa)}
                        title="Editar tarefa"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => removerTarefa(tarefa.id)}
                        title="Excluir tarefa"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* MODAL DE TAREFA */}
      {modalTarefa && (
        <div className="overlay" onClick={() => setModalTarefa(false)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={enviarTarefa}
          >
            <div className="modal-head">
              <div>
                <h2>{editandoTarefa ? "Editar tarefa" : "Nova tarefa"}</h2>
                <p>Defina o próximo passo comercial.</p>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setModalTarefa(false)}
              >
                <X />
              </button>
            </div>

            {erro && <div className="error">{erro}</div>}

            <div className="fields">
              <label className="wide">
                Empresa *
                <select
                  required
                  value={formTarefa.cliente_id}
                  onChange={(e) =>
                    setFormTarefa({
                      ...formTarefa,
                      cliente_id: e.target.value,
                    })
                  }
                >
                  <option value="">Selecione uma empresa</option>
                  {clientes.map((cliente) => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.empresa}
                    </option>
                  ))}
                </select>
              </label>

              <label className="wide">
                Título *
                <input
                  required
                  maxLength="150"
                  placeholder="Ex: Retornar contato pelo WhatsApp"
                  value={formTarefa.titulo}
                  onChange={(e) =>
                    setFormTarefa({
                      ...formTarefa,
                      titulo: e.target.value,
                    })
                  }
                />
              </label>

              <label className="wide">
                Descrição
                <textarea
                  rows="3"
                  placeholder="Detalhes do que precisa ser feito..."
                  value={formTarefa.descricao}
                  onChange={(e) =>
                    setFormTarefa({
                      ...formTarefa,
                      descricao: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Data de vencimento *
                <input
                  type="date"
                  required
                  value={formTarefa.data_vencimento}
                  onChange={(e) =>
                    setFormTarefa({
                      ...formTarefa,
                      data_vencimento: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Status
                <select
                  value={formTarefa.status}
                  onChange={(e) =>
                    setFormTarefa({
                      ...formTarefa,
                      status: e.target.value,
                    })
                  }
                >
                  <option value="Pendente">Pendente</option>
                  <option value="Concluída">Concluída</option>
                </select>
              </label>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setModalTarefa(false)}
              >
                Cancelar
              </button>

              <button className="primary">
                {editandoTarefa ? "Salvar alterações" : "Criar tarefa"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL DE CLIENTE */}
      {modal && (
        <div className="overlay" onClick={() => setModal(false)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={enviar}
          >
            <div className="modal-head">
              <div>
                <h2>{editando ? "Editar cliente" : "Novo cliente"}</h2>
                <p>Preencha as informações comerciais.</p>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setModal(false)}
              >
                <X />
              </button>
            </div>

            <div className="fields">
              {[
                ["empresa", "Empresa *"],
                ["nome", "Nome do contato *"],
                ["telefone", "Telefone"],
                ["email", "E-mail"],
                ["cidade", "Cidade"],
                ["site", "Site"],
              ].map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    required={["empresa", "nome"].includes(key)}
                    value={form[key] || ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [key]: e.target.value,
                      })
                    }
                  />
                </label>
              ))}

              <label>
                Status
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value,
                    })
                  }
                >
                  {statusDisponiveis.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="wide">
                Observações
                <textarea
                  rows="3"
                  value={form.observacoes || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      observacoes: e.target.value,
                    })
                  }
                />
              </label>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setModal(false)}
              >
                Cancelar
              </button>

              <button className="primary">Salvar cliente</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL DE DETALHES E HISTÓRICO */}
      {detalhe && (
        <div className="overlay" onClick={() => setDetalhe(null)}>
          <div
            className="modal detalhe-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">FICHA COMERCIAL</span>
                <h2>{detalhe.empresa}</h2>
                <p>{detalhe.nome}</p>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setDetalhe(null)}
              >
                <X />
              </button>
            </div>

            <div className="detalhe-abas">
              <button
                type="button"
                className={`detalhe-aba ${
                  abaDetalhe === "dados" ? "active" : ""
                }`}
                onClick={() => mudarAba("dados")}
              >
                <Users size={16} /> Dados
              </button>

              <button
                type="button"
                className={`detalhe-aba ${
                  abaDetalhe === "historico" ? "active" : ""
                }`}
                onClick={() => mudarAba("historico")}
              >
                <History size={16} /> Histórico
              </button>
            </div>

            {erro && <div className="error">{erro}</div>}

            {abaDetalhe === "dados" ? (
              <div className="dados-cliente">
                <div className="dado">
                  <span>EMPRESA</span>
                  <strong>{detalhe.empresa}</strong>
                </div>

                <div className="dado">
                  <span>CONTATO</span>
                  <strong>{detalhe.nome}</strong>
                </div>

                <div className="dado">
                  <span>TELEFONE</span>
                  <strong>{detalhe.telefone || "Não informado"}</strong>
                </div>

                <div className="dado">
                  <span>E-MAIL</span>
                  <strong>{detalhe.email || "Não informado"}</strong>
                </div>

                <div className="dado">
                  <span>CIDADE</span>
                  <strong>{detalhe.cidade || "Não informada"}</strong>
                </div>

                <div className="dado">
                  <span>SITE</span>
                  <strong>{detalhe.site || "Não informado"}</strong>
                </div>

                <div className="dado">
                  <span>STATUS</span>
                  <strong>
                    <span className="status" data-status={detalhe.status}>
                      {detalhe.status}
                    </span>
                  </strong>
                </div>

                <div className="dado dado-observacoes">
                  <span>OBSERVAÇÕES</span>
                  <strong>
                    {detalhe.observacoes || "Nenhuma observação cadastrada."}
                  </strong>
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="primary"
                    onClick={() => abrirWhatsApp(detalhe.telefone)}
                    disabled={!detalhe.telefone}
                  >
                    <MessageCircle size={16} /> Abrir WhatsApp
                  </button>

                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      abrirEditar(detalhe);
                      setDetalhe(null);
                    }}
                  >
                    <Pencil size={16} /> Editar cadastro
                  </button>
                </div>
              </div>
            ) : (
              <div className="historico-area">
                <form className="form-historico" onSubmit={registrarContato}>
                  <h3>
                    <Plus size={17} /> Registrar contato
                  </h3>

                  <label>
                    Canal de contato
                    <select
                      value={canal}
                      onChange={(e) => setCanal(e.target.value)}
                    >
                      {canaisDisponiveis.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    O que aconteceu?
                    <textarea
                      rows="3"
                      placeholder="Ex: Enviei uma mensagem apresentando meus serviços..."
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      required
                    />
                  </label>

                  <button className="primary" disabled={salvandoHistorico}>
                    <Plus size={16} />
                    {salvandoHistorico ? "Salvando..." : "Salvar contato"}
                  </button>
                </form>

                <div className="historico-lista">
                  <h3>
                    <History size={17} /> Registros anteriores
                  </h3>

                  {carregandoHistorico ? (
                    <div className="empty">Carregando histórico...</div>
                  ) : historico.length === 0 ? (
                    <div className="empty historico-vazio">
                      <CalendarDays size={28} />
                      <strong>Nenhum contato registrado</strong>
                      <span>
                        Os contatos realizados com esta empresa aparecerão aqui.
                      </span>
                    </div>
                  ) : (
                    historico.map((registro) => (
                      <div className="registro-historico" key={registro.id}>
                        <div className="registro-topo">
                          <div className="registro-canal">
                            {registro.canal === "WhatsApp" ? (
                              <MessageCircle size={16} />
                            ) : registro.canal === "Telefone" ? (
                              <Phone size={16} />
                            ) : registro.canal === "E-mail" ? (
                              <Mail size={16} />
                            ) : (
                              <CalendarDays size={16} />
                            )}

                            <strong>{registro.canal}</strong>
                          </div>

                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => removerRegistro(registro.id)}
                            title="Excluir registro"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <p>{registro.descricao}</p>

                        <span className="registro-data">
                          {formatarData(registro.data_contato)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
