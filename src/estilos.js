// Cores e estilos do app: equivalem ao estilo.css da versão web (fatura-web), com a
// paleta azul do Material 3. O tema (claro/escuro) segue o do sistema, como o
// prefers-color-scheme.
import { useMemo } from "react";
import { StyleSheet, useColorScheme } from "react-native";

export const CORES = {
  claro: {
    escuro: false,
    fundo: "#f8f9ff",
    superficie: "#ffffff",
    superficie2: "#e9edf8",
    texto: "#191c22",
    textoSuave: "#4a5163",
    destaque: "#3a5ba9",
    sobreDestaque: "#ffffff",
    realce: "#dae2ff",
    sobreRealce: "#001946",
    borda: "#d6dbe8",
    erro: "#ba1a1a",
    credito: "#1b6c35",
    alerta: "#8a5100",
    barra: "#3a5ba9",
    sobreBarra: "#ffffff",
    botaoBarra: "rgba(255,255,255,0.14)",
    botaoBarraAtivo: "rgba(255,255,255,0.26)",
    selo: "#ffb870",
    sobreSelo: "#2d1600",
  },
  escuro: {
    escuro: true,
    fundo: "#11131a",
    superficie: "#1b1e27",
    superficie2: "#242835",
    texto: "#e1e2eb",
    textoSuave: "#b0b6c8",
    destaque: "#b1c5ff",
    sobreDestaque: "#002c70",
    realce: "#21438f",
    sobreRealce: "#dae2ff",
    borda: "#333849",
    erro: "#ffb4ab",
    credito: "#8ad89b",
    alerta: "#ffb870",
    barra: "#1b1f2a",
    sobreBarra: "#d8e2ff",
    botaoBarra: "rgba(255,255,255,0.07)",
    botaoBarraAtivo: "rgba(255,255,255,0.16)",
    selo: "#ffb870",
    sobreSelo: "#2d1600",
  },
};

export const ALTURA_BARRA = 56;
export const LARGURA = 640;
const RAIO = 16;

// Roboto embutida no app (plugin expo-font no app.json, pesos 400/500/600/700): é a fonte
// que o Chrome usa para o system-ui da versão web. Sem ela, o texto sai na fonte do
// fabricante (Samsung, Xiaomi...), um pouco diferente da versão web.
export const FONTE = "Roboto";

/** Põe a FONTE em todo estilo de texto (os que têm fontSize ou fontWeight). */
function comFonte(estilos) {
  for (const estilo of Object.values(estilos)) {
    if (estilo.fontSize != null || estilo.fontWeight != null) estilo.fontFamily ??= FONTE;
  }
  return estilos;
}

/** Devolve { cores, e } com os estilos do tema atual. */
export function useEstilos() {
  const tema = useColorScheme() === "dark" ? "escuro" : "claro";
  return useMemo(() => {
    const cores = CORES[tema];
    return { cores, e: criarEstilos(cores) };
  }, [tema]);
}

function criarEstilos(c) {
  const cartao = {
    marginBottom: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: c.borda,
    borderRadius: RAIO,
    backgroundColor: c.superficie,
  };
  const botao = {
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: 24,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  };
  const campo = {
    height: 48,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: c.borda,
    borderRadius: 12,
    backgroundColor: c.superficie2,
    color: c.texto,
    fontSize: 17,
  };
  const chip = {
    paddingVertical: 2,
    paddingHorizontal: 10,
    borderRadius: 999,
    overflow: "hidden",
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  };

  return StyleSheet.create(comFonte({
    // ---------- Estrutura ----------
    app: { flex: 1, backgroundColor: c.fundo },
    tela: { flex: 1 },
    pagina: { padding: 16, width: "100%", maxWidth: LARGURA, alignSelf: "center" },
    texto: { color: c.texto, fontSize: 16, lineHeight: 22 },
    textoSuave: { color: c.textoSuave, fontSize: 16, lineHeight: 22 },
    negrito: { fontWeight: "700" },
    linhaFlex: { flexDirection: "row", alignItems: "center", gap: 8 },

    // ---------- Cartões ----------
    cartao,
    tituloCartao: { color: c.texto, fontSize: 20, fontWeight: "600" },
    subtitulo: {
      flexShrink: 1,
      color: c.destaque,
      fontSize: 13,
      fontWeight: "600",
      letterSpacing: 0.8,
      textTransform: "uppercase",
    },
    cabecalhoLista: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40, marginTop: 8, marginBottom: 6, marginHorizontal: 8 },
    vazio: { alignItems: "center", gap: 12 },
    textoVazio: { color: c.textoSuave, fontSize: 16, lineHeight: 22, textAlign: "center", marginVertical: 16 },
    informativo: { flexDirection: "row", gap: 16, alignItems: "flex-start" },
    dica: { color: c.textoSuave, fontSize: 13, lineHeight: 18 },
    sub: { color: c.textoSuave, fontSize: 13, lineHeight: 18 },

    // ---------- Formulários ----------
    formulario: { gap: 14 },
    rotulo: { color: c.textoSuave, fontSize: 14, fontWeight: "600", marginBottom: 6 },
    campo,
    campoFocado: { borderColor: c.destaque },
    campoComBotao: { justifyContent: "center" },
    campoSenha: { paddingRight: 52 },
    botaoDentroDoCampo: { position: "absolute", right: 2 },
    seletor: { ...campo, flexDirection: "row", alignItems: "center", gap: 8, paddingRight: 8 },
    seletorTexto: { flex: 1, color: c.texto, fontSize: 17 },
    opcao: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
    caixaMarcar: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: c.textoSuave,
      alignItems: "center",
      justifyContent: "center",
    },
    caixaMarcada: { borderColor: c.destaque, backgroundColor: c.destaque },
    campoLinha: { flexDirection: "row", alignItems: "flex-end", gap: 12 },

    // ---------- Botões ----------
    botaoPrincipal: { ...botao, backgroundColor: c.destaque },
    botaoPrincipalTexto: { color: c.sobreDestaque, fontSize: 16, fontWeight: "600" },
    botaoSecundario: { ...botao, backgroundColor: c.superficie2 },
    botaoSecundarioTexto: { color: c.texto, fontSize: 16, fontWeight: "600" },
    botaoPerigoTexto: { color: c.erro },
    botaoTexto: { minHeight: 40, paddingHorizontal: 12, borderRadius: 20, flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
    botaoTextoRotulo: { color: c.destaque, fontSize: 15, fontWeight: "600" },
    botaoRedondo: {
      width: 56,
      height: 56,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.destaque,
      elevation: 3,
    },
    acoes: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "flex-end" },
    pressionado: { opacity: 0.7 },
    desativado: { opacity: 0.38 },

    // ---------- Linhas ----------
    linhas: {
      borderWidth: 1,
      borderColor: c.borda,
      borderRadius: RAIO,
      backgroundColor: c.superficie,
      overflow: "hidden",
      marginBottom: 16,
    },
    linha: { flexDirection: "row", alignItems: "center", backgroundColor: c.superficie },
    linhaSeparada: { borderTopWidth: 1, borderTopColor: c.borda },
    linhaPrincipal: {
      flex: 1,
      minWidth: 0,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 60,
      paddingVertical: 8,
      paddingLeft: 16,
      paddingRight: 12,
    },
    linhaPressionada: { backgroundColor: c.superficie2 },
    linhaTexto: { flex: 1, minWidth: 0, gap: 2 },
    nome: { color: c.texto, fontSize: 16, fontWeight: "500" },
    valor: { color: c.texto, fontSize: 16, fontWeight: "600", fontVariant: ["tabular-nums"] },
    credito: { color: c.credito },
    alerta: { color: c.alerta },
    erro: { color: c.erro },
    data: { width: 44, color: c.textoSuave, fontSize: 13, fontVariant: ["tabular-nums"] },
    aEnviar: { color: c.destaque, fontWeight: "600" },
    contagem: {
      paddingVertical: 2,
      paddingHorizontal: 10,
      borderRadius: 999,
      overflow: "hidden",
      backgroundColor: c.superficie2,
      color: c.textoSuave,
      fontSize: 13,
      fontVariant: ["tabular-nums"],
    },

    // ---------- Chips ----------
    chip: { ...chip, backgroundColor: c.superficie2, color: c.textoSuave },
    chipAberta: { ...chip, backgroundColor: c.realce, color: c.sobreRealce },
    chipBotao: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: 36,
      paddingHorizontal: 12,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.borda,
    },

    // ---------- Início e resumo ----------
    navegacaoMes: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
    mes: { color: c.texto, fontSize: 20, fontWeight: "600", textAlign: "center", flex: 1 },
    // Como o .blocos do web: grade de colunas com no mínimo 140 de largura (as larguras
    // são calculadas em ResumoCompras), e o total numa linha inteira.
    blocos: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
    bloco: {
      minHeight: 92,
      gap: 2,
      paddingTop: 12,
      paddingHorizontal: 14,
      paddingBottom: 14,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: c.borda,
      borderRadius: RAIO,
      backgroundColor: c.superficie,
    },
    blocoTotal: { width: "100%", minHeight: 72, justifyContent: "center" },
    blocoEscolhido: { borderColor: c.destaque, backgroundColor: c.realce },
    blocoValor: { marginTop: "auto", color: c.texto, fontSize: 18, fontWeight: "700", fontVariant: ["tabular-nums"] },
    blocoValorTotal: { marginTop: 0, fontSize: 26 },
    blocoNome: { color: c.texto, opacity: 0.8, fontSize: 12, fontWeight: "600", letterSpacing: 0.5 },
    blocoTextoEscolhido: { color: c.sobreRealce },
    // Proporção do gasto da categoria no total do período, rente à borda de baixo.
    blocoBarra: { position: "absolute", left: 0, bottom: 0, height: 4, backgroundColor: c.destaque, opacity: 0.6 },
    busca: { marginBottom: 12, justifyContent: "center" },
    campoBusca: { paddingLeft: 48 },
    iconeBusca: { position: "absolute", left: 14 },
    avisoLojas: { flexDirection: "row", alignItems: "center", gap: 12, borderColor: c.alerta },

    // ---------- Fatura ----------
    topoFatura: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 12 },
    detalhes: { gap: 8, marginBottom: 12 },
    detalhe: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
    detalheRotulo: { color: c.textoSuave, fontSize: 14 },
    detalheValor: { flexShrink: 1, color: c.texto, fontSize: 15, fontWeight: "500", textAlign: "right" },
    destaqueValor: { fontSize: 20, fontWeight: "700" },
    conferencia: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 8 },
    conferenciaTexto: { flex: 1, color: c.alerta, fontSize: 14, lineHeight: 20 },
    conferenciaOk: { color: c.credito },
    recolhivel: { marginTop: 4, marginBottom: 8 },
    recolhivelTitulo: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 40 },
    recolhivelTexto: { color: c.destaque, fontSize: 15, fontWeight: "600" },
    itemLista: { color: c.texto, fontSize: 14, lineHeight: 21 },

    // ---------- Lojas ----------
    abas: { flexDirection: "row", gap: 4, marginBottom: 12, padding: 4, borderRadius: 24, backgroundColor: c.superficie2 },
    aba: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", minHeight: 40, borderRadius: 20 },
    abaAtual: { backgroundColor: c.superficie, elevation: 1 },
    abaTexto: { color: c.textoSuave, fontSize: 15, fontWeight: "600" },
    abaTextoAtual: { color: c.destaque },
    barraBusca: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
    editorSugestao: { gap: 14, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 4, backgroundColor: c.superficie },
    sugestaoAberta: { backgroundColor: c.realce },
    parecidas: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
    previa: { gap: 8, padding: 12, borderRadius: 12, backgroundColor: c.superficie2 },
    previaTitulo: { color: c.texto, fontSize: 15, fontWeight: "600" },
    previaLinha: { flexDirection: "row", alignItems: "center", gap: 8 },
    padraoLinha: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
    tipoPadrao: { ...campo, width: 136, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 2 },

    // ---------- Diálogos ----------
    fundoDialogo: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end", alignItems: "center" },
    dialogo: {
      width: "100%",
      maxWidth: 560,
      maxHeight: "92%",
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      backgroundColor: c.superficie,
      elevation: 8,
    },
    dialogoCabecalho: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 20, paddingRight: 8, paddingTop: 12, paddingBottom: 4 },
    dialogoTitulo: { flex: 1, color: c.texto, fontSize: 20, fontWeight: "600" },
    dialogoCorpo: { paddingHorizontal: 20, paddingTop: 8, gap: 14 },
    opcaoLista: { minHeight: 52, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", gap: 12 },
    opcaoListaEscolhida: { backgroundColor: c.realce },
    opcaoListaTexto: { flex: 1, color: c.texto, fontSize: 16 },

    // ---------- Aviso de versão nova ----------
    avisoAtualizacao: { borderColor: c.destaque, gap: 14 },
    acoesAtualizacao: { flexDirection: "row", flexWrap: "wrap", gap: 8 },

    // ---------- Modo offline ----------
    chipOffline: { ...chip, marginLeft: 4, backgroundColor: c.botaoBarraAtivo, color: c.sobreBarra },
    sincronizacao: {
      ...cartao,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderColor: c.destaque,
      backgroundColor: c.realce,
    },
    sincronizacaoTexto: { flex: 1, color: c.sobreRealce, fontSize: 14, lineHeight: 20 },
    selo: {
      position: "absolute",
      top: 2,
      right: 0,
      minWidth: 20,
      paddingHorizontal: 5,
      borderRadius: 10,
      overflow: "hidden",
      backgroundColor: c.selo,
      color: c.sobreSelo,
      fontSize: 11,
      fontWeight: "700",
      textAlign: "center",
    },

    // ---------- Aviso (rodapé) ----------
    aviso: { position: "absolute", left: 16, right: 16, alignItems: "center" },
    avisoCaixa: {
      maxWidth: 560,
      paddingVertical: 14,
      paddingHorizontal: 20,
      borderRadius: 12,
      backgroundColor: "#2e3038",
      elevation: 6,
    },
    avisoCaixaErro: { backgroundColor: "#93000a" },
    avisoTexto: { color: "#eef0fa", fontSize: 15, lineHeight: 21 },
    avisoTextoErro: { color: "#ffdad6" },
  }));
}
