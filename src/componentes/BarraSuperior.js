// Barra superior: título e, com o usuário logado, os atalhos das telas principais
// (início, faturas, importar, lojas com o número de compras sem loja, sair) e o chip "Offline".
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEstilos, ALTURA_BARRA, FONTE, LARGURA } from "../estilos";
import { useDados } from "../estado/dados";
import { useOcupado } from "../servicos/api";
import BotaoIcone from "./BotaoIcone";

const ATALHOS = [
  { tela: "inicio", icone: "home", rotulo: "Início" },
  { tela: "faturas", icone: "receipt_long", rotulo: "Faturas" },
  { tela: "importar", icone: "upload_file", rotulo: "Importar OFX" },
  { tela: "lojas", icone: "storefront", rotulo: "Lojas" },
];

export default function BarraSuperior({ titulo, logado, tela, aoIr, aoSair }) {
  const { cores, e } = useEstilos();
  const { conexao, quantidadeSugestoes } = useDados();
  const ocupado = useOcupado();
  const insets = useSafeAreaInsets();

  const atual = (a) => tela === a.tela || (a.tela === "faturas" && tela === "fatura");

  return (
    <View
      style={[
        estilos.barra,
        {
          backgroundColor: cores.barra,
          paddingTop: insets.top,
          height: ALTURA_BARRA + insets.top,
          paddingLeft: Math.max(16, insets.left),
          paddingRight: Math.max(4, insets.right),
        },
      ]}
    >
      <View style={estilos.conteudo}>
        <Text numberOfLines={1} accessibilityRole="header" style={[estilos.titulo, { color: cores.sobreBarra }]}>
          {titulo}
        </Text>
        {logado && conexao === "offline" && (
          <Text style={e.chipOffline} accessibilityLabel="Offline: alterações guardadas neste aparelho">
            Offline
          </Text>
        )}

        {/* Indicador de carregamento: o espaço fica reservado para o título não "pular". */}
        <View style={estilos.carregando}>
          {ocupado && <ActivityIndicator size="small" color={cores.sobreBarra} accessibilityLabel="Carregando" />}
        </View>

        {logado && (
          <View style={estilos.acoes}>
            {ATALHOS.map((a) => (
              <View key={a.tela}>
                <BotaoIcone
                  icone={a.icone}
                  rotulo={
                    a.tela === "lojas" && quantidadeSugestoes
                      ? `${a.rotulo} (${quantidadeSugestoes} compras sem loja)`
                      : a.rotulo
                  }
                  aoTocar={() => aoIr(a.tela)}
                  selecionado={atual(a)}
                  cor={cores.sobreBarra}
                  fundo={atual(a) ? cores.botaoBarraAtivo : "transparent"}
                  fundoAtivo={cores.botaoBarraAtivo}
                  tamanho={42}
                />
                {a.tela === "lojas" && quantidadeSugestoes > 0 && (
                  <Text style={e.selo} importantForAccessibility="no" pointerEvents="none">
                    {quantidadeSugestoes > 99 ? "99+" : quantidadeSugestoes}
                  </Text>
                )}
              </View>
            ))}
            <BotaoIcone
              icone="logout"
              rotulo="Sair"
              aoTocar={aoSair}
              cor={cores.sobreBarra}
              fundo="transparent"
              fundoAtivo={cores.botaoBarraAtivo}
              tamanho={42}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    elevation: 4,
    zIndex: 10,
  },
  conteudo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    width: "100%",
    maxWidth: LARGURA,
    alignSelf: "center",
  },
  titulo: {
    flex: 1,
    minWidth: 0,
    fontFamily: FONTE,
    fontSize: 19,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  carregando: {
    width: 28,
    alignItems: "center",
  },
  acoes: {
    flexDirection: "row",
    gap: 0,
  },
});
