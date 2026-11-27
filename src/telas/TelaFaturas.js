// Faturas agrupadas por cartão, da mais recente para a mais antiga.
// Fatura fechada mostra se o total das compras confere com o total informado pelo banco.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import BotaoIcone from "../componentes/BotaoIcone";
import { DialogoTexto } from "../componentes/comuns";
import Icone from "../componentes/Icone";
import { avisar, avisarErro } from "../estado/aviso";
import { sincronizar, useDados } from "../estado/dados";
import { useEstilos } from "../estilos";
import { competenciaCurta, dinheiro, plural } from "../formatar";
import * as api from "../servicos/api";
import Pagina from "./Pagina";

const confere = (f) => (f.situacao === "fechada" && f.totalBanco != null ? f.totalBanco === f.totalCompras : null);

export default function TelaFaturas({ aoAbrirFatura, aoImportar }) {
  const { cores, e } = useEstilos();
  const { faturas, nomeDoCartao } = useDados();
  const [renomeando, setRenomeando] = useState(null); // cartaoId

  if (faturas === null) {
    return (
      <Pagina aoAtualizar={sincronizar}>
        <Text style={e.textoVazio}>Carregando faturas…</Text>
      </Pagina>
    );
  }
  if (!faturas.length) {
    return (
      <Pagina aoAtualizar={sincronizar}>
        <View style={[e.cartao, e.vazio]}>
          <Pressable style={e.botaoRedondo} onPress={aoImportar} accessibilityRole="button" accessibilityLabel="Importar OFX">
            <Icone nome="upload_file" cor={cores.sobreDestaque} />
          </Pressable>
          <Text style={e.textoVazio}>Nenhuma fatura ainda. As faturas são criadas ao importar o arquivo OFX.</Text>
        </View>
      </Pagina>
    );
  }

  const grupos = new Map();
  for (const f of faturas) {
    if (!grupos.has(f.cartaoId)) grupos.set(f.cartaoId, []);
    grupos.get(f.cartaoId).push(f);
  }
  const porCartao = [...grupos.entries()]
    .map(([cartaoId, lista]) => ({ cartaoId, nome: nomeDoCartao(cartaoId), faturas: lista }))
    .sort((a, b) => a.nome.localeCompare(b.nome));

  /** Precisa de internet. */
  async function renomear(nome) {
    const cartaoId = renomeando;
    const atual = nomeDoCartao(cartaoId);
    setRenomeando(null);
    const novo = nome.trim();
    if (!novo || novo === atual) return;
    try {
      await api.renomearCartao(cartaoId, novo);
      await sincronizar();
      avisar("Cartão renomeado.");
    } catch (erro) {
      avisarErro(erro);
    }
  }

  return (
    <Pagina aoAtualizar={sincronizar}>
      {porCartao.map((grupo) => (
        <View key={grupo.cartaoId}>
          <View style={e.cabecalhoLista}>
            <Text style={e.subtitulo} numberOfLines={1}>
              {grupo.nome}
            </Text>
            <Text style={[e.sub, { flex: 1 }]}>final {grupo.cartaoId.slice(-4)}</Text>
            <BotaoIcone
              icone="edit"
              rotulo={`Renomear o cartão ${grupo.nome}`}
              aoTocar={() => setRenomeando(grupo.cartaoId)}
              cor={cores.textoSuave}
              fundo="transparent"
              fundoAtivo={cores.superficie2}
              tamanho={40}
            />
          </View>
          <View style={e.linhas}>
            {grupo.faturas.map((f, i) => {
              const ok = confere(f);
              return (
                <Pressable
                  key={f.id}
                  onPress={() => aoAbrirFatura(f.id)}
                  accessibilityRole="button"
                  style={({ pressed }) => [e.linhaPrincipal, i > 0 && e.linhaSeparada, pressed && e.linhaPressionada]}
                >
                  <View style={e.linhaTexto}>
                    <Text style={e.nome}>{competenciaCurta(f.competencia)}</Text>
                    <Text style={e.sub} numberOfLines={1}>
                      {plural(f.quantidade, "compra", "compras")}
                      {f.pagamento ? ` · paga ${dinheiro(-Math.abs(f.pagamento.valor))}` : ""}
                    </Text>
                  </View>
                  <Text style={f.situacao === "aberta" ? e.chipAberta : e.chip}>{f.situacao}</Text>
                  {ok !== null && (
                    <View accessibilityLabel={ok ? "confere com o banco" : `não confere com o banco: ${dinheiro(f.totalBanco)}`}>
                      <Icone nome={ok ? "check_circle" : "warning"} cor={ok ? cores.credito : cores.alerta} tamanho={20} />
                    </View>
                  )}
                  <Text style={e.valor}>{dinheiro(f.totalCompras)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      <DialogoTexto
        visivel={!!renomeando}
        titulo="Renomear cartão"
        rotulo="Nome do cartão"
        inicial={renomeando ? nomeDoCartao(renomeando) : ""}
        aoConfirmar={renomear}
        aoFechar={() => setRenomeando(null)}
      />
    </Pagina>
  );
}
