// Peças pequenas que substituem o que o HTML dá pronto na versão web: <dialog>,
// <select>, checkbox, <details>, <dl>, confirm() e prompt().
import { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEstilos } from "../estilos";
import { useAlturaTeclado } from "./teclado";
import Aviso from "./Aviso";
import Botao from "./Botao";
import BotaoIcone from "./BotaoIcone";
import Campo from "./Campo";
import Icone from "./Icone";

/** confirm() nativo: resolve true se a pessoa tocou no botão de confirmar. */
export function confirmar(titulo, mensagem, { botao = "OK", perigo = false } = {}) {
  return new Promise((resolver) => {
    Alert.alert(
      titulo,
      mensagem,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolver(false) },
        { text: botao, style: perigo ? "destructive" : "default", onPress: () => resolver(true) },
      ],
      { cancelable: true, onDismiss: () => resolver(false) }
    );
  });
}

/**
 * Diálogo que sobe do rodapé (o <dialog> da versão web). O conteúdo rola; o aviso do
 * rodapé aparece por cima dele também, para os erros não ficarem escondidos.
 */
export function Dialogo({ visivel, titulo, aoFechar, children }) {
  const { cores, e } = useEstilos();
  const insets = useSafeAreaInsets();
  const teclado = useAlturaTeclado();
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={aoFechar} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={e.fundoDialogo} onPress={aoFechar} accessibilityLabel="Fechar">
        <Pressable style={[e.dialogo, { marginBottom: teclado }]} onPress={() => {}} accessible={false}>
          <View style={e.dialogoCabecalho}>
            <Text style={e.dialogoTitulo} accessibilityRole="header" numberOfLines={2}>
              {titulo}
            </Text>
            <BotaoIcone icone="close" rotulo="Fechar" aoTocar={aoFechar} cor={cores.textoSuave} fundo="transparent" fundoAtivo={cores.superficie2} />
          </View>
          <ScrollView
            contentContainerStyle={[e.dialogoCorpo, { paddingBottom: 20 + (teclado ? 0 : insets.bottom) }]}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </Pressable>
      </Pressable>
      <Aviso />
    </Modal>
  );
}

/** Rótulo e campo de texto. */
export function CampoRotulado({ rotulo, style, ...props }) {
  const { e } = useEstilos();
  return (
    <View style={style}>
      <Text style={e.rotulo}>{rotulo}</Text>
      <Campo accessibilityLabel={rotulo} {...props} />
    </View>
  );
}

/**
 * O <select>: mostra a opção escolhida e abre a lista das opções.
 * opcoes: [{ valor, rotulo }]
 */
export function Seletor({ rotulo, valor, opcoes, aoEscolher, vazio = "Escolher…", estilo }) {
  const { cores, e } = useEstilos();
  const [aberto, setAberto] = useState(false);
  const atual = opcoes.find((o) => o.valor === valor);
  return (
    <View style={estilo}>
      {rotulo ? <Text style={e.rotulo}>{rotulo}</Text> : null}
      <Pressable
        onPress={() => setAberto(true)}
        accessibilityRole="button"
        accessibilityLabel={`${rotulo ?? "Opção"}: ${atual?.rotulo ?? vazio}`}
        style={({ pressed }) => [e.seletor, pressed && e.linhaPressionada]}
      >
        <Text style={[e.seletorTexto, !atual && { color: cores.textoSuave }]} numberOfLines={1}>
          {atual?.rotulo ?? vazio}
        </Text>
        <Icone nome="expandir" cor={cores.textoSuave} />
      </Pressable>

      <Dialogo visivel={aberto} titulo={rotulo ?? "Escolher"} aoFechar={() => setAberto(false)}>
        <View style={{ marginHorizontal: -20 }}>
          {opcoes.map((o) => {
            const escolhida = o.valor === valor;
            return (
              <Pressable
                key={String(o.valor)}
                onPress={() => {
                  setAberto(false);
                  aoEscolher(o.valor);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: escolhida }}
                style={({ pressed }) => [e.opcaoLista, escolhida && e.opcaoListaEscolhida, pressed && e.linhaPressionada]}
              >
                <Text style={e.opcaoListaTexto}>{o.rotulo}</Text>
                {escolhida && <Icone nome="check" cor={cores.destaque} />}
              </Pressable>
            );
          })}
        </View>
      </Dialogo>
    </View>
  );
}

/** Checkbox com texto. */
export function Opcao({ texto, marcada, aoTrocar, estilo }) {
  const { cores, e } = useEstilos();
  return (
    <Pressable
      onPress={() => aoTrocar(!marcada)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!marcada }}
      hitSlop={6}
      style={[e.opcao, estilo]}
    >
      <View style={[e.caixaMarcar, marcada && e.caixaMarcada]}>
        {marcada && <Icone nome="check" cor={cores.sobreDestaque} tamanho={18} />}
      </View>
      <Text style={[e.texto, { flexShrink: 1 }]}>{texto}</Text>
    </Pressable>
  );
}

/** O <details>: título que abre e fecha o conteúdo. */
export function Recolhivel({ titulo, inicial = false, children }) {
  const { cores, e } = useEstilos();
  const [aberto, setAberto] = useState(inicial);
  return (
    <View style={e.recolhivel}>
      <Pressable
        onPress={() => setAberto((a) => !a)}
        accessibilityRole="button"
        accessibilityState={{ expanded: aberto }}
        hitSlop={6}
        style={e.recolhivelTitulo}
      >
        <Text style={e.recolhivelTexto}>{titulo}</Text>
        <Icone nome="expandir" cor={cores.destaque} tamanho={22} girar={aberto} />
      </Pressable>
      {aberto && <View style={{ gap: 6 }}>{children}</View>}
    </View>
  );
}

/** Uma linha do <dl>: rótulo à esquerda, valor à direita. */
export function Detalhe({ rotulo, children, estiloValor }) {
  const { e } = useEstilos();
  return (
    <View style={e.detalhe}>
      <Text style={e.detalheRotulo}>{rotulo}</Text>
      <Text style={[e.detalheValor, estiloValor]}>{children}</Text>
    </View>
  );
}

/** Mensagem de conferência: ok (verde, com o ✓) ou alerta (laranja, com o ⚠). */
export function Conferencia({ ok, children }) {
  const { cores, e } = useEstilos();
  return (
    <View style={e.conferencia} accessibilityRole={ok ? undefined : "alert"}>
      <Icone nome={ok ? "check_circle" : "warning"} cor={ok ? cores.credito : cores.alerta} tamanho={20} />
      <Text style={[e.conferenciaTexto, ok && e.conferenciaOk]}>{children}</Text>
    </View>
  );
}

/** Botão só com texto (e ícone opcional), na cor de destaque. */
export function BotaoTexto({ titulo, icone, aoTocar, desativado }) {
  const { cores, e } = useEstilos();
  return (
    <Pressable
      onPress={aoTocar}
      disabled={desativado}
      accessibilityRole="button"
      hitSlop={4}
      style={({ pressed }) => [e.botaoTexto, pressed && { backgroundColor: cores.superficie2 }, desativado && e.desativado]}
    >
      {icone && <Icone nome={icone} cor={cores.destaque} tamanho={20} />}
      <Text style={e.botaoTextoRotulo}>{titulo}</Text>
    </Pressable>
  );
}

/** O prompt(): um diálogo com um campo de texto. */
export function DialogoTexto({ visivel, titulo, rotulo, inicial = "", botao = "Salvar", maxLength = 60, aoConfirmar, aoFechar }) {
  const [texto, setTexto] = useState(inicial);
  const [abertoCom, setAbertoCom] = useState(null);
  // Cada vez que abre, começa do valor atual.
  if (visivel && abertoCom !== inicial) {
    setAbertoCom(inicial);
    setTexto(inicial);
  }
  if (!visivel && abertoCom !== null) setAbertoCom(null);

  return (
    <Dialogo visivel={visivel} titulo={titulo} aoFechar={aoFechar}>
      <CampoRotulado
        rotulo={rotulo}
        value={texto}
        onChangeText={setTexto}
        autoFocus
        maxLength={maxLength}
        returnKeyType="done"
        onSubmitEditing={() => aoConfirmar(texto)}
      />
      <Botao titulo={botao} aoTocar={() => aoConfirmar(texto)} />
    </Dialogo>
  );
}
