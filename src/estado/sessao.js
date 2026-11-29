// Sessão da conta única (contas-api): o token e o nome para exibir.
//
// No Android cada app tem seu próprio armazenamento, então aqui a sessão é só deste app
// (no navegador ela é dividida entre os apps web). A conta é a mesma do Questões e do
// Listas. Nada sensível fica no aparelho: nem senha, nem dados que deem acesso a outra conta.
//
// Transição: quem entrou antes da conta única tem aqui um token da extrato-api. Ele continua
// valendo até vencer (no máximo 2026-12-29) e não é renovado; depois, o login é pela contas-api.
import { gravarLocal, lerLocal, removerLocal } from "../servicos/armazenamento";
import { criarLoja, useLoja } from "./loja";

const CHAVE = "sessao";

/** Faltando menos que isso para vencer, o token é trocado por um novo (ver servicos/api.js). */
const RENOVAR_COM = 15 * 24 * 60 * 60_000;

/** Lê a carga do token (sem conferir a assinatura: isso é papel das APIs). */
function carga(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4)));
  } catch {
    return null;
  }
}

function lerSessao() {
  const sessao = lerLocal(CHAVE);
  const exp = sessao?.usuario?.id && carga(sessao.token ?? "")?.exp;
  return typeof exp === "number" && exp * 1000 > Date.now() ? sessao : null;
}

const loja = criarLoja({ sessao: lerSessao() });

export const obterToken = () => loja.obter().sessao?.token ?? null;

/** Usuário logado ({ id, nome }) ou null. */
export function useUsuario() {
  return useLoja(loja).sessao?.usuario ?? null;
}

export function iniciarSessao({ token, usuario }) {
  const sessao = { token, usuario };
  loja.definir({ sessao });
  gravarLocal(CHAVE, sessao);
}

/** A contas-api mandou um token novo (o atual estava perto de vencer): troca sem sair. */
export function renovarToken(novo) {
  const atual = loja.obter().sessao;
  if (atual && carga(novo)?.iss === "contas-api") iniciarSessao({ ...atual, token: novo });
}

/** Só o token da conta única é renovado, e só quando faltam menos de 15 dias. */
export function precisaRenovar() {
  const dados = carga(obterToken() ?? "");
  return dados?.iss === "contas-api" && typeof dados.exp === "number" && dados.exp * 1000 - Date.now() < RENOVAR_COM;
}

export function encerrarSessao() {
  loja.definir({ sessao: null });
  removerLocal(CHAVE);
}
