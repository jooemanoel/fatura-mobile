// Uma sugestão de loja (compras sem loja agrupadas). O nome sugerido pode ser corrigido
// ("AMERICANAS F485BA" -> "AMERICANAS"; "CIA" -> "CIA DOS CALCADOS"): enquanto o padrão não
// for editado à mão, ele acompanha o nome, se o nome for o começo do estabelecimento.
// Antes de gravar, a prévia mostra o que o padrão reconhece.
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { avisar, avisarErro } from "../estado/aviso";
import { useDados } from "../estado/dados";
import { useEstilos } from "../estilos";
import { dinheiro, normalizar, plural } from "../formatar";
import * as api from "../servicos/api";
import Botao from "./Botao";
import CampoPadrao from "./CampoPadrao";
import { BotaoTexto, CampoRotulado, confirmar, Seletor } from "./comuns";
import Icone from "./Icone";
import PreviaPadroes from "./PreviaPadroes";

export default function CartaoSugestao({ sugestao: s, aberta, separada, aoAbrir, aoResolver }) {
  const { cores, e } = useEstilos();
  const { categorias, categoriaPorId, lojas } = useDados();

  const [modo, setModo] = useState(s.tipo); // "nova" | "adicionar"
  const [nome, setNome] = useState(s.nome);
  const [categoria, setCategoria] = useState(s.categoria ?? "");
  const [lojaId, setLojaId] = useState(s.lojaId ?? "");
  const [padrao, setPadrao] = useState({ ...s.padrao });
  const [padraoEditado, setPadraoEditado] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [conferindo, setConferindo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const previas = useRef(new Map()); // chave do pedido -> resultado

  const loja = lojas.find((l) => l.id === lojaId) ?? null;
  const minimo = padrao.tipo === "prefixo" ? 2 : 3;
  const padraoValido = padrao.texto.length >= minimo;
  const padroesFinais = modo === "adicionar" && loja ? [...loja.padroes, padrao] : [padrao];

  // O padrão acompanha o nome: se todo estabelecimento do grupo começa com o nome, o padrão é o
  // nome (reconhece qualquer filial); senão (o nome é um apelido), fica o sugerido.
  function mudarNome(n) {
    setNome(n);
    if (padraoEditado || modo !== "nova") return;
    const texto = normalizar(n);
    setPadrao(texto.length >= 2 && s.estabelecimentos.every((x) => x.startsWith(texto)) ? { tipo: "prefixo", texto } : { ...s.padrao });
  }

  function editarPadrao(novo) {
    setPadraoEditado(true);
    setPadrao(novo);
  }

  // Prévia automática só no cartão aberto (cada uma relê compras no servidor). Espera a pessoa
  // parar de digitar, e um padrão já conferido neste cartão não é pedido de novo.
  const pedido = JSON.stringify({ padroes: padroesFinais, lojaId: modo === "adicionar" ? lojaId : undefined });
  const podeConferir = aberta && padraoValido && !(modo === "adicionar" && !loja);
  useEffect(() => {
    if (!podeConferir) return;
    const guardada = previas.current.get(pedido);
    if (guardada) {
      setResultado(guardada);
      return;
    }
    let cancelado = false;
    const espera = setTimeout(async () => {
      setConferindo(true);
      try {
        const r = await api.previaLoja(JSON.parse(pedido));
        previas.current.set(pedido, r);
        if (!cancelado) setResultado(r);
      } catch (erro) {
        if (!cancelado) setResultado(null);
        avisarErro(erro);
      } finally {
        if (!cancelado) setConferindo(false);
      }
    }, 800);
    return () => {
      cancelado = true;
      clearTimeout(espera);
      setConferindo(false);
    };
  }, [podeConferir, pedido]);

  function adicionarA(id) {
    setModo("adicionar");
    setLojaId(id);
    setPadraoEditado(true); // o nome deixa de mandar no padrão
  }

  function voltarParaNova() {
    setModo("nova");
    setLojaId("");
  }

  async function aplicar() {
    if (!padraoValido) return avisar(`O padrão precisa de pelo menos ${minimo} letras ou números.`, "erro");
    setEnviando(true);
    try {
      let resposta;
      if (modo === "nova") {
        resposta = await api.criarLoja({ nome, categoria: categoria || null, padroes: [padrao] });
        avisar(`Loja ${resposta.loja.nome} criada: ${plural(resposta.comprasAtualizadas, "compra reconhecida", "compras reconhecidas")}.`);
      } else {
        resposta = await api.alterarLoja(lojaId, { padroes: padroesFinais });
        avisar(`Padrão acrescentado a ${resposta.loja.nome}: ${plural(resposta.comprasAtualizadas, "compra atualizada", "compras atualizadas")}.`);
      }
      setEnviando(false);
      aoResolver({ loja: resposta.loja, pendencias: resposta.pendencias });
    } catch (erro) {
      setEnviando(false);
      // Já existe loja com esse nome: oferece acrescentar o padrão a ela.
      if (erro.status === 409 && erro.detalhes?.lojaId) {
        adicionarA(erro.detalhes.lojaId);
        avisar(erro.message, "erro", 6000);
      } else {
        avisarErro(erro);
      }
    }
  }

  async function ignorarTodos() {
    const n = s.estabelecimentos.length;
    const ok = await confirmar(
      "Ignorar",
      `Ignorar ${n === 1 ? "este estabelecimento" : `estes ${n} estabelecimentos`}? ` +
        "As compras ficam como avulsas (sem loja) e saem das sugestões, para todos os usuários.",
      { botao: "Ignorar" }
    );
    if (!ok) return;
    setEnviando(true);
    try {
      const pendencias = { resolvidas: [], novas: 0 };
      for (const est of s.estabelecimentos) {
        const resposta = await api.ignorar(est);
        pendencias.resolvidas.push(...resposta.pendencias.resolvidas);
        pendencias.novas += resposta.pendencias.novas;
      }
      avisar("Ignorado. Dá para desfazer na aba Ignoradas.");
      setEnviando(false);
      aoResolver({ loja: null, pendencias });
    } catch (erro) {
      setEnviando(false);
      avisarErro(erro);
    }
  }

  const opcoesLojas = lojas.map((l) => ({ valor: l.id, rotulo: l.nome }));

  return (
    <View style={[separada && e.linhaSeparada, aberta && e.sugestaoAberta]}>
      <Pressable
        onPress={aoAbrir}
        accessibilityRole="button"
        accessibilityState={{ expanded: aberta }}
        style={({ pressed }) => [e.linhaPrincipal, pressed && e.linhaPressionada]}
      >
        <View style={e.linhaTexto}>
          <Text style={e.nome} numberOfLines={1}>
            {s.nome}
          </Text>
          <Text style={e.sub} numberOfLines={1}>
            {s.tipo === "adicionar" ? `acrescentar à loja ${s.nome}` : s.exemplos.join(" · ")}
          </Text>
        </View>
        <Text style={e.contagem}>{s.quantidade}</Text>
        <Text style={e.valor}>{dinheiro(s.total)}</Text>
      </Pressable>

      {aberta && (
        <View style={e.editorSugestao}>
          <Text style={e.sub}>
            {plural(s.quantidade, "compra", "compras")}: {s.exemplos.join(" · ")}
          </Text>

          {modo === "nova" ? (
            <>
              <CampoRotulado rotulo="Nome da loja" value={nome} onChangeText={mudarNome} maxLength={60} autoCapitalize="characters" />
              <Seletor
                rotulo="Categoria"
                valor={categoria}
                opcoes={[{ valor: "", rotulo: "Sem categoria" }, ...categorias.map((c) => ({ valor: c.id, rotulo: c.nome }))]}
                aoEscolher={setCategoria}
              />
              {s.parecidas.length > 0 && (
                <View style={e.parecidas}>
                  <Text style={e.sub}>Lojas parecidas:</Text>
                  {s.parecidas.map((p) => (
                    <Pressable key={p.id} onPress={() => adicionarA(p.id)} accessibilityRole="button" style={({ pressed }) => [e.chipBotao, pressed && e.linhaPressionada]}>
                      <Icone nome="merge" cor={cores.destaque} tamanho={18} />
                      <Text style={e.texto}>{p.nome}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <Seletor
                rotulo="Ou acrescentar a uma loja que já existe"
                valor=""
                opcoes={opcoesLojas}
                vazio="Escolher loja…"
                aoEscolher={(id) => id && adicionarA(id)}
              />
            </>
          ) : (
            <>
              <Seletor rotulo="Acrescentar à loja" valor={lojaId} opcoes={opcoesLojas} aoEscolher={setLojaId} />
              <Text style={e.dica}>Categoria: {categoriaPorId(loja?.categoria)?.nome ?? "sem categoria"} (da loja).</Text>
              <BotaoTexto titulo="Criar uma loja nova" aoTocar={voltarParaNova} />
            </>
          )}

          <CampoPadrao padrao={padrao} aoMudar={editarPadrao} rotulo="Reconhecer compras cujo estabelecimento" />
          <Text style={e.dica}>
            Estabelecimento{s.estabelecimentos.length > 1 ? "s" : ""}: {s.estabelecimentos.join(", ")}
          </Text>

          <PreviaPadroes resultado={resultado} carregando={conferindo} />

          <View style={e.acoes}>
            <Botao tipo="secundario" icone="block" titulo="Ignorar" desativado={enviando} aoTocar={ignorarTodos} />
            <Botao
              titulo={modo === "nova" ? "Criar loja" : "Acrescentar"}
              desativado={enviando || !padraoValido || !!resultado?.conflitos.length}
              aoTocar={aplicar}
            />
          </View>
        </View>
      )}
    </View>
  );
}
