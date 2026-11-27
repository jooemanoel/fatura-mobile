// Resultado de POST /lojas/previa: o que os padrões reconheceriam nas suas compras.
import { Text, View } from "react-native";
import { useEstilos } from "../estilos";
import { plural } from "../formatar";
import { Conferencia } from "./comuns";

const total = (lista) => lista.reduce((s, g) => s + g.quantidade, 0);

export default function PreviaPadroes({ resultado, carregando }) {
  const { e } = useEstilos();
  if (!carregando && !resultado) return null;

  if (carregando) {
    return (
      <View style={e.previa} accessibilityLiveRegion="polite">
        <Text style={e.dica}>Conferindo o que o padrão reconhece…</Text>
      </View>
    );
  }

  const capturadas = total(resultado.captura);
  const perdidas = total(resultado.perdidas);
  return (
    <View style={e.previa} accessibilityLiveRegion="polite">
      {resultado.conflitos.map((c) => (
        <Conferencia key={c.padrao.tipo + c.padrao.texto}>
          O padrão &quot;{c.padrao.texto}&quot; já é da loja {c.loja.nome}.
        </Conferencia>
      ))}

      <Text style={e.previaTitulo}>
        Reconhece {plural(capturadas, "compra sua", "compras suas")}
        {resultado.tomadasDeOutrasLojas
          ? ` — ${resultado.tomadasDeOutrasLojas} hoje ${resultado.tomadasDeOutrasLojas === 1 ? "está" : "estão"} em outra loja`
          : ""}
      </Text>
      {resultado.captura.map((g) => (
        <View key={g.estabelecimento + (g.lojaAtual?.id ?? "")} style={e.previaLinha}>
          <View style={{ flex: 1 }}>
            <Text style={[e.itemLista, g.lojaAtual && e.alerta]} numberOfLines={1}>
              {g.nomeEstabelecimento}
            </Text>
            {g.lojaAtual && <Text style={e.sub}>hoje em {g.lojaAtual.nome}</Text>}
          </View>
          <Text style={e.contagem}>{g.quantidade}</Text>
        </View>
      ))}

      {perdidas > 0 && (
        <>
          <Text style={[e.previaTitulo, e.alerta]}>Deixa de reconhecer {plural(perdidas, "compra", "compras")}</Text>
          {resultado.perdidas.map((g) => (
            <View key={g.estabelecimento} style={e.previaLinha}>
              <Text style={[e.itemLista, { flex: 1 }]} numberOfLines={1}>
                {g.nomeEstabelecimento}
              </Text>
              <Text style={e.contagem}>{g.quantidade}</Text>
            </View>
          ))}
        </>
      )}
      <Text style={e.dica}>A prévia mostra só as suas compras; as lojas valem para todos os usuários.</Text>
    </View>
  );
}
