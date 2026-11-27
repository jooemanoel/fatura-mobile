// Camada de acesso à fatura-api (as mesmas rotas do fatura-web).
// Os componentes não chamam fetch diretamente: pedem os dados a estas funções.
import { criarLoja as criarEstado, useLoja } from "../estado/loja";
import { encerrarSessao, obterToken } from "../estado/sessao";

// Defina EXPO_PUBLIC_API_URL (ver .env.example) para usar outra API.
const API_URL = (process.env.EXPO_PUBLIC_API_URL || "https://fatura-api-jooemanoel.vercel.app").replace(/\/$/, "");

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

async function chamar(metodo, caminho, corpo) {
  const headers = { Accept: "application/json" };
  if (corpo !== undefined) headers["Content-Type"] = "application/json";
  const token = obterToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const controle = new AbortController();
  const temporizador = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  carga.definir({ pendentes: carga.obter().pendentes + 1 });
  try {
    let resposta;
    try {
      resposta = await fetch(API_URL + caminho, {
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
      // Token vencido ou inválido: volta para a tela de login.
      if (resposta.status === 401 && headers.Authorization) encerrarSessao();
      throw new ErroApi(resposta.status, dados?.erro || `Erro inesperado (HTTP ${resposta.status})`, dados?.detalhes);
    }
    return dados;
  } finally {
    clearTimeout(temporizador);
    carga.definir({ pendentes: carga.obter().pendentes - 1 });
  }
}

const id = encodeURIComponent;

// Sessão
export const entrar = (nome, senha) => chamar("POST", "/auth/login", { nome, senha });
export const cadastrar = (nome, senha) => chamar("POST", "/auth/cadastro", { nome, senha });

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
