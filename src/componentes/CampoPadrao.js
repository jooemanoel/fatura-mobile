// Um padrão de loja: "começa com" (prefixo) ou "contém", sobre o nome do estabelecimento
// normalizado (só A-Z e 0-9: "Cia dos Calçados" vira "CIADOSCALCADOS").
// O tipo é escolhido em dois botões acima do campo (cabe melhor no celular que um select).
//
// Enquanto a pessoa digita, o campo mostra o texto como foi digitado (normalizar a cada
// tecla faria o cursor pular); o padrão normalizado segue para quem usa a cada mudança,
// e o campo passa a mostrá-lo ao perder o foco.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useEstilos } from "../estilos";
import { normalizar } from "../formatar";
import Campo from "./Campo";

const TIPOS = [
  { valor: "prefixo", rotulo: "começa com" },
  { valor: "contem", rotulo: "contém" },
];

export default function CampoPadrao({ padrao, aoMudar, rotulo = "Padrão", estilo }) {
  const { e } = useEstilos();
  const [rascunho, setRascunho] = useState(null); // texto digitado, só com o campo em foco

  return (
    <View style={[{ flex: 1, minWidth: 0 }, estilo]}>
      <Text style={e.rotulo}>{rotulo}</Text>
      <View style={[e.abas, { marginBottom: 8 }]} accessibilityRole="radiogroup">
        {TIPOS.map((t) => {
          const atual = padrao.tipo === t.valor;
          return (
            <Pressable
              key={t.valor}
              onPress={() => aoMudar({ ...padrao, tipo: t.valor })}
              accessibilityRole="radio"
              accessibilityState={{ checked: atual }}
              style={[e.aba, { minHeight: 34 }, atual && e.abaAtual]}
            >
              <Text style={[e.abaTexto, { fontSize: 14 }, atual && e.abaTextoAtual]}>{t.rotulo}</Text>
            </Pressable>
          );
        })}
      </View>
      <Campo
        value={rascunho ?? padrao.texto}
        onFocus={() => setRascunho(padrao.texto)}
        onChangeText={(texto) => {
          setRascunho(texto);
          aoMudar({ ...padrao, texto: normalizar(texto) });
        }}
        onBlur={() => setRascunho(null)}
        maxLength={40}
        autoCapitalize="characters"
        autoCorrect={false}
        accessibilityLabel={`Texto do padrão (${padrao.tipo === "contem" ? "contém" : "começa com"})`}
      />
    </View>
  );
}
