// Faixa no alto do conteúdo quando os dados na tela podem estar desatualizados:
// sem internet (com a hora da última sincronização), alterações ainda não enviadas
// ou falha ao sincronizar. Com tudo em dia, não aparece.
import { Text, View } from "react-native";
import { useDados, sincronizar } from "../estado/dados";
import { useEstilos } from "../estilos";
import { dataHora, plural } from "../formatar";
import { BotaoTexto } from "./comuns";
import Icone from "./Icone";

export default function AvisoConexao() {
  const { cores, e } = useEstilos();
  const { aEnviar, conexao, erroDeSincronizacao, faturas, sincronizadoEm } = useDados();

  const pendentes = aEnviar ? plural(aEnviar, "alteração ainda não enviada", "alterações ainda não enviadas") : "";
  let texto = "";
  if (conexao === "offline") {
    if (faturas === null) texto = "Sem internet. Os dados aparecem depois da primeira sincronização.";
    else {
      const quando = sincronizadoEm ? ` · dados de ${dataHora(sincronizadoEm)}` : "";
      texto = `Sem internet${quando}${pendentes ? ` · ${pendentes}` : ""}.`;
    }
  } else if (conexao === "erro") {
    texto = `Não foi possível sincronizar: ${erroDeSincronizacao}`;
  }
  if (!texto) return null;

  return (
    <View style={e.sincronizacao} accessibilityLiveRegion="polite">
      <Icone nome={conexao === "erro" ? "warning" : "wifi"} cor={cores.sobreRealce} tamanho={20} />
      <Text style={e.sincronizacaoTexto}>{texto}</Text>
      <BotaoTexto titulo="Tentar" aoTocar={sincronizar} desativado={conexao === "sincronizando"} />
    </View>
  );
}
