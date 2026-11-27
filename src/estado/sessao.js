// Sessão do usuário: o token (JWT) emitido pela fatura-api e o nome para exibir.
//
// A senha nunca fica no aparelho, nem nada que dê acesso a outra conta. O token é
// assinado pela API; alterá-lo o invalida. (As faturas e compras ficam guardadas para
// o modo offline: ver estado/dados.js.)
import { gravarLocal, lerLocal, removerLocal } from "../servicos/armazenamento";
import { criarLoja, useLoja } from "./loja";

const CHAVE = "sessao";

function lerSessao() {
  const sessao = lerLocal(CHAVE);
  return sessao?.token && !expirado(sessao.token) ? sessao : null;
}

/** Lê a validade gravada no próprio token (sem conferir a assinatura: isso é papel da API). */
function expirado(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const carga = JSON.parse(atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4)));
    return typeof carga.exp === "number" && carga.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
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

/** A API mandou um token novo (o atual estava perto de vencer): troca sem sair. */
export function renovarToken(novo) {
  const atual = loja.obter().sessao;
  if (atual) iniciarSessao({ ...atual, token: novo });
}

export function encerrarSessao() {
  loja.definir({ sessao: null });
  removerLocal(CHAVE);
}
