// Camada de acesso à fatura-api (as mesmas rotas do fatura-web) e à contas-api, para o login.
// Os componentes não chamam fetch diretamente: pedem os dados a estas funções.
import { criarLoja as criarEstado, useLoja } from "../estado/loja";
import { encerrarSessao, obterToken, precisaRenovar, renovarToken } from "../estado/sessao";

// Defina EXPO_PUBLIC_API_URL (ver .env.example) para usar outra API.
const API_URL = (process.env.EXPO_PUBLIC_API_URL || "https://fatura-api-jooemanoel.vercel.app").replace(/\/$/, "");
// Login, cadastro e renovação do token: conta única, a mesma do Questões e do Listas.
const CONTAS_URL = (process.env.EXPO_PUBLIC_CONTAS_URL || "https://contas-api-jooemanoel.vercel.app").replace(/\/$/, "");

// A função na Vercel pode demorar a "acordar"; a importação e as mudanças de loja
// recalculam muitas compras. Sem resposta nesse tempo, conta como sem conexão.
const TEMPO_LIMITE_MS = 30000;

export class ErroApi extends Error {
  constructor(status, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes ?? null;
  }
}

/** Requisições em andamento: alimenta o indicador de carregamento da barra superior. */
const carga = criarEstado({ pendentes: 0 });
export const useOcupado = () => useLoja(carga).pendentes > 0;

async function chamar(metodo, caminho, corpo, base = API_URL) {
  const headers = { Accept: "application/json" };
  if (corpo !== undefined) headers["Content-Type"] = "application/json";
  const enviado = obterToken();
  if (enviado) headers.Authorization = `Bearer ${enviado}`;

  const controle = new AbortController();
  const temporizador = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  carga.definir({ pendentes: carga.obter().pendentes + 1 });
  try {
    let resposta;
    try {
      resposta = await fetch(base + caminho, {
        method: metodo,
        headers,
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
        signal: controle.signal,
      });
    } catch {
      // status 0 = sem conexão: o núcleo entra no modo offline.
      throw new ErroApi(0, "Sem conexão com o servidor. Verifique a internet.");
    }

    if (resposta.status === 204) return null;
    const dados = await resposta.json().catch(() => null);

    if (!resposta.ok) {
      // Token vencido ou inválido: volta para a tela de login. Se o token mudou no meio
      // do caminho (renovado, ou um login novo), a recusa era do antigo.
      if (resposta.status === 401 && enviado && enviado === obterToken()) encerrarSessao();
      throw new ErroApi(resposta.status, dados?.erro || `Erro inesperado (HTTP ${resposta.status})`, dados?.detalhes);
    }
    if (enviado && base === API_URL) renovarSePreciso();
    return dados;
  } finally {
    clearTimeout(temporizador);
    carga.definir({ pendentes: carga.obter().pendentes - 1 });
  }
}

const id = encodeURIComponent;

// Quem usa o app com frequência não é mandado para o login: perto de vencer, o token é
// trocado por um novo. Uma tentativa por hora no máximo; sem internet, fica para depois.
let ultimaRenovacao = 0;
function renovarSePreciso() {
  if (!precisaRenovar() || Date.now() - ultimaRenovacao < 60 * 60_000) return;
  ultimaRenovacao = Date.now();
  chamar("POST", "/auth/renovar", undefined, CONTAS_URL)
    .then((r) => r?.token && renovarToken(r.token))
    .catch(() => {});
}

// Sessão
export const entrar = (nome, senha) => chamar("POST", "/auth/login", { nome, senha }, CONTAS_URL);
export const cadastrar = (nome, senha) => chamar("POST", "/auth/cadastro", { nome, senha }, CONTAS_URL);

// Sincronização (modo offline): ver sincronizacao/nucleo.js
export const buscarMudancas = (desde) =>
  chamar("GET", `/sincronizacao${desde ? `?desde=${encodeURIComponent(desde)}` : ""}`);
export const enviarOperacoes = (operacoes) => chamar("POST", "/sincronizacao", { operacoes });

// Cartões e faturas
export const renomearCartao = (cartaoId, nome) => chamar("PATCH", `/cartoes/${id(cartaoId)}`, { nome });
export const excluirFatura = (faturaId) => chamar("DELETE", `/faturas/${id(faturaId)}`);

// Importação: { nomeArquivo, conteudo, competencia?, removerAusentes? }
export const previaImportacao = (dados) => chamar("POST", "/importacoes/previa", dados);
export const importar = (dados) => chamar("POST", "/importacoes", dados);

// Lojas (compartilhadas entre os usuários)
export const buscarSugestoes = () => chamar("GET", "/lojas/sugestoes");
/** { padroes, lojaId? } -> { captura, tomadasDeOutrasLojas, perdidas, conflitos } */
export const previaLoja = (dados) => chamar("POST", "/lojas/previa", dados);
export const criarLoja = (dados) => chamar("POST", "/lojas", dados);
export const alterarLoja = (lojaId, campos) => chamar("PATCH", `/lojas/${id(lojaId)}`, campos);
export const excluirLoja = (lojaId) => chamar("DELETE", `/lojas/${id(lojaId)}`);
export const juntarLojas = (destinoId, origemId) => chamar("POST", `/lojas/${id(destinoId)}/juntar`, { origemId });

// Estabelecimentos ignorados (compras avulsas, sem loja)
export const buscarIgnorados = () => chamar("GET", "/ignorados");
export const ignorar = (estabelecimento) => chamar("POST", "/ignorados", { estabelecimento });
export const desfazerIgnorado = (estabelecimento) => chamar("DELETE", `/ignorados/${id(estabelecimento)}`);
