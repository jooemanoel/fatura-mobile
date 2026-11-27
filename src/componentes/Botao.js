// Botões de texto do app: "principal" (cheio) e "secundario" (fundo suave), com ícone
// opcional; perigo pinta o texto do secundário de vermelho (excluir).
import { Pressable, Text } from "react-native";
import { useEstilos } from "../estilos";
import Icone from "./Icone";

export default function Botao({ tipo = "principal", titulo, icone, perigo, aoTocar, desativado, style }) {
  const { cores, e } = useEstilos();
  const secundario = tipo === "secundario";
  const caixa = secundario ? e.botaoSecundario : e.botaoPrincipal;
  const texto = [secundario ? e.botaoSecundarioTexto : e.botaoPrincipalTexto, perigo && e.botaoPerigoTexto];
  const corIcone = perigo ? cores.erro : secundario ? cores.texto : cores.sobreDestaque;

  return (
    <Pressable
      onPress={aoTocar}
      disabled={desativado}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!desativado }}
      style={({ pressed }) => [caixa, pressed && e.pressionado, desativado && e.desativado, style]}
    >
      {icone && <Icone nome={icone} cor={corIcone} tamanho={20} />}
      <Text style={texto}>{titulo}</Text>
    </Pressable>
  );
}
