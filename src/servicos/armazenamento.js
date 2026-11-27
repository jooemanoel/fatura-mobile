// Leitura e gravação de dados no aparelho (equivale ao localStorage da versão web).
// Usa a API síncrona do kv-store do expo-sqlite: a sessão e as faturas guardadas já
// estão disponíveis quando a tela abre. Nenhuma falha aqui pode quebrar o app: na
// pior hipótese, nada é salvo. Não há o limite de ~5 MB do localStorage.
import Storage from "expo-sqlite/kv-store";

const PREFIXO = "fatura:";

export function lerLocal(chave) {
  try {
    const texto = Storage.getItemSync(PREFIXO + chave);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export function gravarLocal(chave, valor) {
  try {
    Storage.setItemSync(PREFIXO + chave, JSON.stringify(valor));
  } catch (erro) {
    console.warn(`Não foi possível salvar "${chave}" no aparelho:`, erro);
  }
}

export function removerLocal(chave) {
  try {
    Storage.removeItemSync(PREFIXO + chave);
  } catch {
    // nada a fazer
  }
}

/** O armazém que o núcleo do modo offline espera ({ ler, gravar, apagar }). */
export const armazemDoAparelho = { ler: lerLocal, gravar: gravarLocal, apagar: removerLocal };
