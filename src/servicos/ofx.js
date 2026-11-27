// Escolher e ler arquivos OFX do aparelho (Downloads, Drive, anexo do e-mail…).
// O BB grava o OFX em windows-1252 (acentos como "Próxima" e "CARTÃO"); o app lê os
// bytes e decodifica aqui, sem depender de TextDecoder.
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { decodificarWindows1252 } from "./windows1252";

const TAMANHO_MAXIMO = 1_000_000; // bytes: uma fatura tem bem menos

/**
 * Abre o seletor de arquivos do Android. Devolve [{ nome, conteudo }] dos arquivos
 * escolhidos (vazio se cancelou), com { nome, erro } nos que não deu para ler.
 */
export async function escolherOfx() {
  const resultado = await DocumentPicker.getDocumentAsync({
    // O Android costuma não conhecer o tipo do .ofx: aceita qualquer um e confere pelo nome.
    type: "*/*",
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (resultado.canceled) return [];

  const arquivos = [];
  for (const a of resultado.assets ?? []) {
    const nome = a.name ?? "arquivo.ofx";
    if (!/\.ofx$/i.test(nome)) {
      arquivos.push({ nome, erro: "Não é um arquivo .ofx." });
      continue;
    }
    if (a.size && a.size > TAMANHO_MAXIMO) {
      arquivos.push({ nome, erro: "Arquivo grande demais para uma fatura." });
      continue;
    }
    try {
      const bytes = await new File(a.uri).bytes();
      arquivos.push({ nome, conteudo: decodificarWindows1252(bytes) });
    } catch {
      arquivos.push({ nome, erro: "Não foi possível ler o arquivo." });
    }
  }
  return arquivos;
}
