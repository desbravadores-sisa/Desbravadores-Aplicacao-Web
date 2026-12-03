import { useEffect, useState } from "react";
import SectionHeader from "../components/SectionHeader/SectionHeader";
import api, { atualizarUnidadeUsuario } from "../service/api";
import styles from "./Usuarios.module.css";

const SEM_UNIDADE = "";

function valorAtual(usuario, pendentes) {
  return pendentes[usuario.id] ?? String(usuario.idUnidade ?? SEM_UNIDADE);
}

function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [pendentes, setPendentes] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [salvandoId, setSalvandoId] = useState(null);
  const [mensagem, setMensagem] = useState(null);

  async function carregar() {
    try {
      setCarregando(true);
      setErro("");
      const [usuariosResp, unidadesResp] = await Promise.all([
        api.get("/usuarios"),
        api.get("/unidades/diretor")
      ]);
      const lista = Array.isArray(usuariosResp.data) ? usuariosResp.data : [];
      setUsuarios(lista);
      setUnidades(Array.isArray(unidadesResp.data) ? unidadesResp.data : []);
      setPendentes(Object.fromEntries(lista.map((u) => [u.id, String(u.idUnidade ?? SEM_UNIDADE)])));
    } catch (err) {
      const status = err.response?.status;
      setErro(status === 403
        ? "Acesso restrito à diretoria."
        : "Não foi possível carregar os usuários. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function alterarSelecao(id, valor) {
    setPendentes((atuais) => ({ ...atuais, [id]: valor }));
    setMensagem(null);
  }

  async function salvar(usuario) {
    const valor = valorAtual(usuario, pendentes);
    try {
      setSalvandoId(usuario.id);
      setMensagem(null);
      const atualizado = await atualizarUnidadeUsuario(usuario.id, valor === SEM_UNIDADE ? null : Number(valor));
      setUsuarios((atuais) => atuais.map((u) => (u.id === usuario.id ? { ...u, ...atualizado } : u)));
      setPendentes((atuais) => ({ ...atuais, [usuario.id]: String(atualizado.idUnidade ?? SEM_UNIDADE) }));
      setMensagem({ tipo: "sucesso", texto: `Unidade de ${usuario.nome} atualizada.` });
    } catch (err) {
      setMensagem({
        tipo: "erro",
        texto: err.response?.data?.message || "Não foi possível atualizar a unidade deste usuário."
      });
    } finally {
      setSalvandoId(null);
    }
  }

  return (
    <main className={styles.page}>
      <SectionHeader
        title="Usuários"
        subtitle="Reatribua a unidade dos conselheiros, inclusive quando uma unidade é excluída"
      />

      {carregando && <p>Carregando usuários...</p>}
      {erro && <p className={styles.erro} role="alert">{erro}</p>}
      {mensagem && (
        <p className={mensagem.tipo === "sucesso" ? styles.sucesso : styles.erro} role="status">
          {mensagem.texto}
        </p>
      )}

      {!carregando && !erro && usuarios.length === 0 && (
        <p>Nenhum usuário ativo no clube.</p>
      )}

      {!carregando && !erro && usuarios.length > 0 && (
        <div className={styles.tabelaWrapper}>
          <table className={styles.tabela}>
            <thead>
              <tr>
                <th scope="col">Nome</th>
                <th scope="col">E-mail</th>
                <th scope="col">Perfil</th>
                <th scope="col">Unidade</th>
                <th scope="col"><span className={styles.srOnly}>Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((usuario) => {
                const semUnidade = usuario.idUnidade == null;
                const valor = valorAtual(usuario, pendentes);
                const alterado = valor !== String(usuario.idUnidade ?? SEM_UNIDADE);
                const salvando = salvandoId === usuario.id;
                return (
                  <tr key={usuario.id} className={semUnidade ? styles.semUnidade : ""}>
                    <td>
                      {usuario.nome}
                      {semUnidade && <span className={styles.badge}>Sem unidade</span>}
                    </td>
                    <td>{usuario.email}</td>
                    <td>{usuario.tipoConta}</td>
                    <td>
                      <select
                        aria-label={`Unidade de ${usuario.nome}`}
                        value={valor}
                        onChange={(event) => alterarSelecao(usuario.id, event.target.value)}
                        disabled={salvando}
                      >
                        <option value={SEM_UNIDADE}>Sem unidade</option>
                        {unidades.map((unidade) => (
                          <option key={unidade.id} value={String(unidade.id)}>{unidade.nome}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.salvar}
                        onClick={() => salvar(usuario)}
                        disabled={!alterado || salvando}
                      >
                        {salvando ? "Salvando..." : "Salvar"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default Usuarios;
