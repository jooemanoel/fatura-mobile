// Lojas, em três abas: sugestões (compras sem loja agrupadas), lojas cadastradas e
// estabelecimentos ignorados. As lojas são compartilhadas entre todos os usuários.
// Sugestões, ignorados e mudanças de loja precisam de internet.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import BotaoIcone from "../componentes/BotaoIcone";
import Campo from "../componentes/Campo";
import CartaoSugestao from "../componentes/CartaoSugestao";
import DialogoLoja from "../componentes/DialogoLoja";
import Icone from "../componentes/Icone";
import { avisar, avisarErro } from "../estado/aviso";
import { aplicarPendencias, obterSugestoes, recarregarSugestoes, sincronizar, useDados } from "../estado/dados";
import { useUsuario } from "../estado/sessao";
import { useEstilos } from "../estilos";
import { dataHora, normalizar, plural } from "../formatar";
import * as api from "../servicos/api";
import Pagina from "./Pagina";

const ABAS = [
  { id: "sugestoes", rotulo: "Sugestões" },
  { id: "todas", rotulo: "Lojas" },
  { id: "ignoradas", rotulo: "Ignoradas" },
];

const chaveDe = (s) => `${s.tipo}:${s.lojaId ?? ""}:${s.padrao.tipo}:${s.padrao.texto}`;

export default function TelaLojas({ aba, aoTrocarAba }) {
  const { cores, e } = useEstilos();
  const { lojas, quantidadeSugestoes, categoriaPorId, sugestoes } = useDados();
  const usuario = useUsuario();

  // Ao abrir a tela, atualiza: outro usuário pode ter mexido nas lojas.
  // Lojas e compras vêm pela sincronização; as sugestões, só da API.
  useEffect(() => {
    sincronizar();
    recarregarSugestoes();
  }, []);

  // ---------- sugestões ----------
  const [aberta, setAberta] = useState(null);
  // Uma resolvida some da lista; abre a seguinte para seguir no mesmo ritmo. A resposta da
  // API diz quais compras saíram das pendentes: a lista é acertada aqui, sem reler as
  // sugestões (cada leitura passa por todas as compras sem loja).
  async function resolvida(s, { pendencias }) {
    const lista = obterSugestoes() ?? [];
    const proxima = lista[lista.findIndex((x) => chaveDe(x) === chaveDe(s)) + 1];
    await Promise.all([aplicarPendencias(pendencias), sincronizar()]);
    const atuais = obterSugestoes() ?? [];
    setAberta(proxima && atuais.some((x) => chaveDe(x) === chaveDe(proxima)) ? chaveDe(proxima) : null);
  }

  // ---------- lojas ----------
  const [busca, setBusca] = useState("");
  const [editando, setEditando] = useState(null);
  const lojasVisiveis = useMemo(() => {
    const termo = normalizar(busca);
    return lojas.filter(
      (l) => !termo || l.nomeNormalizado?.includes(termo) || normalizar(l.nome).includes(termo) || l.padroes.some((p) => p.texto.includes(termo))
    );
  }, [lojas, busca]);

  async function lojaAlterada(resposta) {
    setEditando(null);
    await Promise.all([sincronizar(), aplicarPendencias(resposta?.pendencias)]);
  }

  // ---------- ignoradas ----------
  const [ignorados, setIgnorados] = useState(null);
  const carregarIgnorados = useCallback(async () => {
    try {
      setIgnorados((await api.buscarIgnorados()).sort((a, b) => a.estabelecimento.localeCompare(b.estabelecimento)));
    } catch (erro) {
      avisarErro(erro);
    }
  }, []);

  function trocarAba(id) {
    if (id === "ignoradas") carregarIgnorados();
    aoTrocarAba(id);
  }

  async function desfazer(i) {
    try {
      const resposta = await api.desfazerIgnorado(i.estabelecimento);
      avisar(`${i.estabelecimento} voltou: ${plural(resposta.comprasAtualizadas, "compra atualizada", "compras atualizadas")}.`);
      await Promise.all([carregarIgnorados(), aplicarPendencias(resposta.pendencias), sincronizar()]);
    } catch (erro) {
      avisarErro(erro);
    }
  }

  async function atualizar() {
    await Promise.all([sincronizar(), aba === "ignoradas" ? carregarIgnorados() : recarregarSugestoes()]);
  }

  return (
    <Pagina aoAtualizar={atualizar}>
      <View style={e.abas} accessibilityRole="tablist">
        {ABAS.map((a) => {
          const atual = aba === a.id;
          const n = a.id === "sugestoes" ? quantidadeSugestoes : a.id === "todas" ? lojas.length : 0;
          return (
            <Pressable
              key={a.id}
              onPress={() => trocarAba(a.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: atual }}
              style={[e.aba, atual && e.abaAtual]}
            >
              <Text style={[e.abaTexto, atual && e.abaTextoAtual]}>{a.rotulo}</Text>
              {n > 0 && <Text style={e.contagem}>{n}</Text>}
            </Pressable>
          );
        })}
      </View>

      {aba === "sugestoes" &&
        (sugestoes === null ? (
          <Text style={e.textoVazio}>Carregando sugestões…</Text>
        ) : !sugestoes.length ? (
          <View style={[e.cartao, e.vazio]}>
            <Icone nome="check_circle" cor={cores.credito} tamanho={40} />
            <Text style={e.textoVazio}>Todas as suas compras têm loja (ou foram ignoradas).</Text>
          </View>
        ) : (
          <>
            <Text style={[e.dica, { marginBottom: 12, marginHorizontal: 8 }]}>
              Compras sem loja, agrupadas. Corrija o nome se precisar (o padrão acompanha), confira a prévia e crie a
              loja. Compras avulsas podem ser ignoradas.
            </Text>
            <View style={e.linhas}>
              {sugestoes.map((s, i) => (
                <CartaoSugestao
                  key={chaveDe(s)}
                  sugestao={s}
                  separada={i > 0}
                  aberta={aberta === chaveDe(s)}
                  aoAbrir={() => setAberta(aberta === chaveDe(s) ? null : chaveDe(s))}
                  aoResolver={(resposta) => resolvida(s, resposta)}
                />
              ))}
            </View>
          </>
        ))}

      {aba === "todas" && (
        <>
          <View style={e.barraBusca}>
            <View style={{ flex: 1, justifyContent: "center" }}>
              <Campo
                value={busca}
                onChangeText={setBusca}
                placeholder="Buscar loja ou padrão"
                accessibilityLabel="Buscar loja ou padrão"
                autoCorrect={false}
                style={e.campoBusca}
              />
              <View style={e.iconeBusca} pointerEvents="none">
                <Icone nome="search" cor={cores.textoSuave} />
              </View>
            </View>
            <BotaoIcone icone="add" rotulo="Nova loja" aoTocar={() => setEditando({})} cor={cores.sobreDestaque} fundo={cores.destaque} fundoAtivo={cores.destaque} tamanho={48} />
          </View>
          {!lojasVisiveis.length ? (
            <Text style={e.textoVazio}>{busca ? "Nenhuma loja encontrada." : "Nenhuma loja cadastrada."}</Text>
          ) : (
            <View style={e.linhas}>
              {lojasVisiveis.map((l, i) => (
                <Pressable
                  key={l.id}
                  onPress={() => setEditando(l)}
                  accessibilityRole="button"
                  style={({ pressed }) => [e.linhaPrincipal, i > 0 && e.linhaSeparada, pressed && e.linhaPressionada]}
                >
                  <Icone nome={categoriaPorId(l.categoria)?.icone ?? "sell"} cor={cores.destaque} />
                  <View style={e.linhaTexto}>
                    <Text style={e.nome} numberOfLines={1}>
                      {l.nome}
                    </Text>
                    <Text style={e.sub} numberOfLines={1}>
                      {categoriaPorId(l.categoria)?.nome ?? "sem categoria"} ·{" "}
                      {l.padroes.map((p) => (p.tipo === "contem" ? `*${p.texto}*` : `${p.texto}*`)).join(", ")}
                    </Text>
                  </View>
                  <Icone nome="chevron_right" cor={cores.textoSuave} />
                </Pressable>
              ))}
            </View>
          )}
          <Text style={[e.dica, { marginHorizontal: 8 }]}>As lojas valem para todos os usuários do app.</Text>
        </>
      )}

      {aba === "ignoradas" &&
        (ignorados === null ? (
          <Text style={e.textoVazio}>Carregando…</Text>
        ) : !ignorados.length ? (
          <Text style={e.textoVazio}>Nenhum estabelecimento ignorado.</Text>
        ) : (
          <>
            <Text style={[e.dica, { marginBottom: 12, marginHorizontal: 8 }]}>
              Compras destes estabelecimentos ficam sem loja e fora das sugestões.
            </Text>
            <View style={e.linhas}>
              {ignorados.map((i, n) => (
                <View key={i.estabelecimento} style={[e.linha, n > 0 && e.linhaSeparada]}>
                  <View style={[e.linhaPrincipal, { paddingRight: 4 }]}>
                    <View style={e.linhaTexto}>
                      <Text style={e.nome} numberOfLines={1}>
                        {i.estabelecimento}
                      </Text>
                      <Text style={e.sub}>
                        {i.ignoradoPor === usuario?.id ? "por você" : "por outro usuário"} em {dataHora(i.em)}
                      </Text>
                    </View>
                  </View>
                  <BotaoIcone
                    icone="undo"
                    rotulo={`Desfazer: voltar a sugerir ${i.estabelecimento}`}
                    aoTocar={() => desfazer(i)}
                    cor={cores.destaque}
                    fundo="transparent"
                    fundoAtivo={cores.superficie2}
                  />
                </View>
              ))}
            </View>
          </>
        ))}

      {editando && <DialogoLoja key={editando.id ?? "nova"} loja={editando} aoFechar={() => setEditando(null)} aoAlterar={lojaAlterada} />}
    </Pagina>
  );
}
