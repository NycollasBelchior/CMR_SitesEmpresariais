
import { useEffect, useState } from "react";
import {
  Plus, Pencil, Trash2, X, MapPin, BriefcaseBusiness,
  CheckCircle2, Circle
} from "lucide-react";

import {
  listarNichos, salvarNicho, excluirNicho,
  listarCidades, salvarCidade, excluirCidade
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

  async function carregarDados() {
    setCarregando(true);
    setErro("");

    try {
      const [dadosNichos, dadosCidades] = await Promise.all([
        listarNichos(),
        listarCidades()
      ]);

      setNichos(dadosNichos);
      setCidades(dadosCidades);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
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
      await salvarNicho({
        nome: nomeNicho.trim(),
        descricao: descricaoNicho.trim(),
        ativo: true
      }, editandoNicho);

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
      await salvarNicho({
        nome: nicho.nome,
        descricao: nicho.descricao || "",
        ativo: !nicho.ativo
      }, nicho.id);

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
      await salvarCidade({
        nome: nomeCidade.trim(),
        estado: estadoCidade.trim().toUpperCase(),
        ativo: true
      }, editandoCidade);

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
      await salvarCidade({
        nome: cidade.nome,
        estado: cidade.estado || "SC",
        ativo: !cidade.ativo
      }, cidade.id);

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

  const listaAtual = aba === "nichos" ? nichos : cidades;
  const ativos = listaAtual.filter(item => item.ativo).length;

  return (
    <section className="config-prospeccao">
      <div className="config-resumo">
        <div className="config-resumo-card">
          <span>{aba === "nichos" ? "TOTAL DE NICHOS" : "TOTAL DE CIDADES"}</span>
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

      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Configurações de prospecção</h2>
            <p>Defina quais segmentos e cidades poderão ser usados nas pesquisas.</p>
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
                  onChange={e => setNomeNicho(e.target.value)}
                />
              </label>

              <label>
                Descrição
                <input
                  placeholder="Descrição opcional do segmento"
                  value={descricaoNicho}
                  onChange={e => setDescricaoNicho(e.target.value)}
                />
              </label>

              <div className="config-form-acoes">
                <button className="primary">
                  <Plus size={16} />
                  {editandoNicho ? "Salvar alterações" : "Adicionar nicho"}
                </button>

                {editandoNicho && (
                  <button type="button" className="secondary" onClick={limparFormulario}>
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
              ) : nichos.map(nicho => (
                <article className={`config-item ${!nicho.ativo ? "inativo" : ""}`} key={nicho.id}>
                  <div className="config-item-icone">
                    <BriefcaseBusiness size={19} />
                  </div>

                  <div className="config-item-info">
                    <strong>{nicho.nome}</strong>
                    <span>{nicho.descricao || "Sem descrição"}</span>
                    <small>{nicho.ativo ? "Ativo" : "Inativo"}</small>
                  </div>

                  <div className="config-item-acoes">
                    <button type="button" className="icon-btn" onClick={() => prepararEdicaoNicho(nicho)} title="Editar">
                      <Pencil size={16} />
                    </button>
                    <button type="button" className="icon-btn" onClick={() => alternarNicho(nicho)} title={nicho.ativo ? "Desativar" : "Ativar"}>
                      {nicho.ativo ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                    </button>
                    <button type="button" className="icon-btn danger" onClick={() => removerNicho(nicho)} title="Excluir">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <>
            <form className="config-formulario" onSubmit={enviarCidade}>
              <h3>{editandoCidade ? "Editar cidade" : "Adicionar nova cidade"}</h3>

              <label>
                Nome da cidade *
                <input
                  required
                  maxLength="100"
                  placeholder="Ex: Itajaí"
                  value={nomeCidade}
                  onChange={e => setNomeCidade(e.target.value)}
                />
              </label>

              <label>
                Estado *
                <input
                  required
                  maxLength="2"
                  value={estadoCidade}
                  onChange={e => setEstadoCidade(e.target.value.toUpperCase())}
                />
              </label>

              <div className="config-form-acoes">
                <button className="primary">
                  <Plus size={16} />
                  {editandoCidade ? "Salvar alterações" : "Adicionar cidade"}
                </button>

                {editandoCidade && (
                  <button type="button" className="secondary" onClick={limparFormulario}>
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
              ) : cidades.map(cidade => (
                <article className={`config-item ${!cidade.ativo ? "inativo" : ""}`} key={cidade.id}>
                  <div className="config-item-icone">
                    <MapPin size={19} />
                  </div>

                  <div className="config-item-info">
                    <strong>{cidade.nome} - {cidade.estado}</strong>
                    <small>{cidade.ativo ? "Ativa" : "Inativa"}</small>
                  </div>

                  <div className="config-item-acoes">
                    <button type="button" className="icon-btn" onClick={() => prepararEdicaoCidade(cidade)} title="Editar">
                      <Pencil size={16} />
                    </button>
                    <button type="button" className="icon-btn" onClick={() => alternarCidade(cidade)} title={cidade.ativo ? "Desativar" : "Ativar"}>
                      {cidade.ativo ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                    </button>
                    <button type="button" className="icon-btn danger" onClick={() => removerCidade(cidade)} title="Excluir">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
