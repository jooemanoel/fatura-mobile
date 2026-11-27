// Resumo por categoria (blocos com o total) e a lista de compras, filtrável pela
// categoria escolhida e por texto. Usado no início (mês) e na fatura.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { grupoDaCompra, nomeDaCompra, useDados } from "../estado/dados";
import { useEstilos } from "../estilos";
import { dataCurta, dinheiro, normalizar } from "../formatar";
import Campo from "./Campo";
import DialogoCompra from "./DialogoCompra";
import Icone from "./Icone";

const MINIMO_BLOCO = 140;
const VAO = 8; // o gap de e.blocos

const soma = (lista) => lista.reduce((s, c) => s + c.valor, 0);

export default function ResumoCompras({ compras, mostrarCartao = false, aoVerLojas }) {
  const { cores, e } = useEstilos();
  const { grupos, nomeDoCartao } = useDados();
  const [filtro, setFiltro] = useState(null); // id do grupo, ou null = todas
  const [busca, setBusca] = useState("");
  const [abertaId, setAbertaId] = useState(null);

  const total = soma(compras);

  // Como o grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)) do web: quantas
  // colunas de 140 cabem (com 8 entre elas), todas da mesma largura.
  const [larguraBlocos, setLarguraBlocos] = useState(0);
  const colunas = Math.max(1, Math.floor((larguraBlocos + VAO) / (MINIMO_BLOCO + VAO)));
  const larguraBloco = larguraBlocos ? Math.floor(((larguraBlocos - VAO * (colunas - 1)) / colunas) * 10) / 10 : null;

  const blocos = useMemo(() => {
    const porGrupo = new Map();
    for (const c of compras) {
      const g = grupoDaCompra(c);
      if (!porGrupo.has(g)) porGrupo.set(g, []);
      porGrupo.get(g).push(c);
    }
    // Proporção do gasto do grupo no gasto total (estornos reduzem o gasto do grupo).
    const gastoTotal = Math.abs(Math.min(soma(compras), 0)) || 1;
    return grupos
      .filter((g) => porGrupo.has(g.id))
      .map((g) => {
        const lista = porGrupo.get(g.id);
        const valor = soma(lista);
        return { ...g, quantidade: lista.length, valor, proporcao: Math.min(1, Math.max(0, -valor / gastoTotal)) };
      });
  }, [compras, grupos]);

  const visiveis = useMemo(() => {
    const termo = normalizar(busca);
    return compras
      .filter((c) => !filtro || grupoDaCompra(c) === filtro)
      .filter(
        (c) =>
          !termo ||
          normalizar(nomeDaCompra(c)).includes(termo) ||
          c.estabelecimento.includes(termo) ||
          normalizar(c.loja?.nome).includes(termo)
      )
      .sort((a, b) => b.data.localeCompare(a.data) || a.valor - b.valor);
  }, [compras, filtro, busca]);

  const tituloFiltro = blocos.find((b) => b.id === filtro)?.nome ?? "Todas as compras";
  // A compra aberta é lida da lista atual: se mudar (ou sumir), o diálogo acompanha.
  const aberta = abertaId ? compras.find((c) => c.id === abertaId) ?? null : null;

  return (
    <View>
      <View style={e.blocos} onLayout={(ev) => setLarguraBlocos(ev.nativeEvent.layout.width)}>
        <Bloco
          total
          nome={`Total · ${compras.length}`}
          valor={total}
          escolhido={filtro === null}
          aoTocar={() => setFiltro(null)}
        />
        {blocos.map((b) => (
          <Bloco
            key={b.id}
            icone={b.icone}
            nome={`${b.nome} · ${b.quantidade}`}
            valor={b.valor}
            proporcao={b.proporcao}
            largura={larguraBloco}
            alerta={b.id === "sem-loja"}
            escolhido={filtro === b.id}
            aoTocar={() => setFiltro(filtro === b.id ? null : b.id)}
          />
        ))}
      </View>

      <View style={e.cabecalhoLista}>
        <Text style={[e.subtitulo, { flex: 1 }]} numberOfLines={1}>
          {tituloFiltro}
        </Text>
        <Text style={e.contagem}>{dinheiro(soma(visiveis))}</Text>
      </View>

      <View style={e.busca}>
        <Campo
          value={busca}
          onChangeText={setBusca}
          placeholder="Buscar compra ou loja"
          accessibilityLabel="Buscar compra ou loja"
          autoCorrect={false}
          returnKeyType="search"
          style={e.campoBusca}
        />
        <View style={e.iconeBusca} pointerEvents="none">
          <Icone nome="search" cor={cores.textoSuave} />
        </View>
      </View>

      {!visiveis.length ? (
        <Text style={e.textoVazio}>Nenhuma compra {busca ? "encontrada" : "aqui"}.</Text>
      ) : (
        <View style={e.linhas}>
          {visiveis.map((c, i) => (
            <Pressable
              key={c.id}
              onPress={() => setAbertaId(c.id)}
              accessibilityRole="button"
              style={({ pressed }) => [e.linhaPrincipal, i > 0 && e.linhaSeparada, pressed && e.linhaPressionada]}
            >
              <Text style={e.data}>{dataCurta(c.data)}</Text>
              <View style={e.linhaTexto}>
                <Text style={e.nome} numberOfLines={1}>
                  {nomeDaCompra(c)}
                </Text>
                <Text style={e.sub} numberOfLines={1}>
                  {c.aEnviar && <Text style={e.aEnviar}>a enviar · </Text>}
                  {c.parcela ? `${c.parcela.numero}/${c.parcela.total} · ` : ""}
                  {mostrarCartao ? `${nomeDoCartao(c.cartaoId)} · ` : ""}
                  {c.descricao || c.loja ? c.nomeEstabelecimento : c.pendente ? "sem loja" : "avulsa"}
                </Text>
              </View>
              <Text style={[e.valor, c.valor > 0 && e.credito]}>{dinheiro(c.valor)}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <DialogoCompra key={abertaId ?? "fechado"} compra={aberta} aoFechar={() => setAbertaId(null)} aoVerLojas={aoVerLojas} />
    </View>
  );
}

function Bloco({ icone, nome, valor, proporcao, alerta, escolhido, total, largura, aoTocar }) {
  const { cores, e } = useEstilos();
  const corTexto = escolhido && e.blocoTextoEscolhido;
  return (
    <Pressable
      onPress={aoTocar}
      accessibilityRole="button"
      accessibilityState={{ selected: escolhido }}
      style={({ pressed }) => [
        e.bloco,
        total ? e.blocoTotal : largura && { width: largura },
        escolhido && e.blocoEscolhido,
        pressed && e.pressionado,
      ]}
    >
      {icone && <Icone nome={icone} cor={escolhido ? cores.sobreRealce : alerta ? cores.alerta : cores.destaque} />}
      <Text style={[e.blocoValor, total && e.blocoValorTotal, corTexto]} numberOfLines={1}>
        {dinheiro(valor)}
      </Text>
      <Text style={[e.blocoNome, corTexto]} numberOfLines={1}>
        {nome}
      </Text>
      {proporcao != null && <View style={[e.blocoBarra, { width: `${proporcao * 100}%` }]} />}
    </Pressable>
  );
}
