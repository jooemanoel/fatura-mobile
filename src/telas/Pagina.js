// Área rolável comum às telas: margens, espaço para o teclado e para o aviso do rodapé,
// o aviso de versão nova e (logado) a faixa de conexão. Puxar para baixo sincroniza.
import { useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AvisoAtualizacao from "../componentes/AvisoAtualizacao";
import AvisoConexao from "../componentes/AvisoConexao";
import { useAlturaTeclado } from "../componentes/teclado";
import { useEstilos } from "../estilos";

export default function Pagina({ children, logado = true, aoAtualizar }) {
  const { cores, e } = useEstilos();
  const insets = useSafeAreaInsets();
  const teclado = useAlturaTeclado();
  const [atualizando, setAtualizando] = useState(false);

  async function atualizar() {
    setAtualizando(true);
    try {
      await aoAtualizar();
    } finally {
      setAtualizando(false);
    }
  }

  return (
    <ScrollView
      style={e.tela}
      contentContainerStyle={[e.pagina, { paddingBottom: 88 + Math.max(insets.bottom, teclado) }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        aoAtualizar ? (
          <RefreshControl refreshing={atualizando} onRefresh={atualizar} colors={[cores.destaque]} progressBackgroundColor={cores.superficie} />
        ) : undefined
      }
    >
      <AvisoAtualizacao />
      {logado && <AvisoConexao />}
      {children}
    </ScrollView>
  );
}
