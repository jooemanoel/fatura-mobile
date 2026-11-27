// Criar ou editar uma loja: nome, categoria e padrões, com prévia do que os padrões
// reconhecem. Também junta duas lojas e exclui. Lojas valem para todos os usuários.
// loja: objeto da loja, { } para criar uma nova. Quem usa passa key={id}: o estado
// recomeça a cada loja aberta.
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { avisar, avisarErro } from "../estado/aviso";
import { useDados } from "../estado/dados";
import { useEstilos } from "../estilos";
import { plural } from "../formatar";
import * as api from "../servicos/api";
import Botao from "./Botao";
import BotaoIcone from "./BotaoIcone";
import CampoPadrao from "./CampoPadrao";
import { BotaoTexto, CampoRotulado, confirmar, Dialogo, Seletor } from "./comuns";
import PreviaPadroes from "./PreviaPadroes";

export default function DialogoLoja({ loja, aoFechar, aoAlterar }) {
  const { cores, e } = useEstilos();
  const { categorias, lojas } = useDados();

  const [nome, setNome] = useState(loja?.nome ?? "");
  const [categoria, setCategoria] = useState(loja?.categoria ?? "");
  const [padroes, setPadroes] = useState((loja?.padroes ?? [{ tipo: "prefixo", texto: "" }]).map((p) => ({ ...p })));
  // Prévia guardada com os padrões que a geraram: se eles mudam, ela deixa de valer.
  const [previa, setPrevia] = useState({ chave: null, resultado: null });
  const [conferindo, setConferindo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [origemId, setOrigemId] = useState("");

  const nova = !loja?.id;
  const outras = lojas.filter((l) => l.id !== loja?.id);
  const validos = padroes.filter((p) => p.texto.length >= (p.tipo === "prefixo" ? 2 : 3));
  const chaveValidos = JSON.stringify(validos);
  const padroesMudaram = chaveValidos !== JSON.stringify(loja?.padroes ?? []);
  const resultado = previa.chave === chaveValidos ? previa.resultado : null;

  useEffect(() => {
    if (!loja || !padroesMudaram || !validos.length) return;
    let cancelado = false;
    const espera = setTimeout(async () => {
      setConferindo(true);
      try {
        const r = await api.previaLoja({ padroes: JSON.parse(chaveValidos), lojaId: loja?.id });
        if (!cancelado) setPrevia({ chave: chaveValidos, resultado: r });
      } catch (erro) {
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
    // validos e padroesMudaram derivam de chaveValidos
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveValidos]);

  if (!loja) return null;

  const trocarPadrao = (i, p) => setPadroes((lista) => lista.map((q, j) => (j === i ? p : q)));
  const removerPadrao = (i) => setPadroes((lista) => lista.filter((_, j) => j !== i));

  async function salvar() {
    if (!validos.length) return avisar("A loja precisa de ao menos um padrão.", "erro");
    setEnviando(true);
    try {
      let resposta;
      if (nova) {
        resposta = await api.criarLoja({ nome, categoria: categoria || null, padroes: validos });
      } else {
        const campos = {};
        if (nome.trim() !== loja.nome) campos.nome = nome;
        if ((categoria || null) !== (loja.categoria ?? null)) campos.categoria = categoria || null;
        if (padroesMudaram) campos.padroes = validos;
        if (!Object.keys(campos).length) return aoFechar();
        resposta = await api.alterarLoja(loja.id, campos);
      }
      const n = resposta.comprasAtualizadas;
      avisar(`Loja ${resposta.loja.nome} ${nova ? "criada" : "salva"}${n ? `: ${plural(n, "compra atualizada", "compras atualizadas")}` : ""}.`);
      aoAlterar(resposta);
    } catch (erro) {
      avisarErro(erro);
      setEnviando(false);
    }
  }

  async function juntar() {
    const origem = outras.find((l) => l.id === origemId);
    if (!origem) return;
    const ok = await confirmar(
      "Juntar lojas",
      `Juntar ${origem.nome} em ${loja.nome}?\n\n` +
        `${origem.nome} deixa de existir: os padrões e as compras dela passam para ${loja.nome}, para todos os usuários.`,
      { botao: "Juntar" }
    );
    if (!ok) return;
    setEnviando(true);
    try {
      const resposta = await api.juntarLojas(loja.id, origem.id);
      avisar(`${origem.nome} juntada a ${resposta.loja.nome}.`);
      aoAlterar(resposta);
    } catch (erro) {
      avisarErro(erro);
      setEnviando(false);
    }
  }

  async function excluir() {
    const ok = await confirmar(
      "Excluir loja",
      `Excluir a loja ${loja.nome}? As compras dela voltam a ficar sem loja, para todos os usuários.`,
      { botao: "Excluir", perigo: true }
    );
    if (!ok) return;
    setEnviando(true);
    try {
      const resposta = await api.excluirLoja(loja.id);
      avisar(`Loja excluída: ${plural(resposta.comprasAtualizadas, "compra ficou", "compras ficaram")} sem loja.`);
      aoAlterar(resposta);
    } catch (erro) {
      avisarErro(erro);
      setEnviando(false);
    }
  }

  return (
    <Dialogo visivel titulo={nova ? "Nova loja" : "Loja"} aoFechar={aoFechar}>
      <CampoRotulado rotulo="Nome" value={nome} onChangeText={setNome} maxLength={60} autoCapitalize="characters" />
      <Seletor
        rotulo="Categoria"
        valor={categoria}
        opcoes={[{ valor: "", rotulo: "Sem categoria" }, ...categorias.map((c) => ({ valor: c.id, rotulo: c.nome }))]}
        aoEscolher={setCategoria}
      />

      <Text style={[e.subtitulo, { marginTop: 4 }]}>Reconhecer compras cujo estabelecimento</Text>
      {padroes.map((p, i) => (
        <View key={i} style={e.padraoLinha}>
          <CampoPadrao padrao={p} aoMudar={(novo) => trocarPadrao(i, novo)} rotulo={`Padrão ${i + 1}`} />
          <BotaoIcone
            icone="delete"
            rotulo={`Remover o padrão ${p.texto}`}
            desativado={padroes.length === 1}
            aoTocar={() => removerPadrao(i)}
            cor={cores.textoSuave}
            fundo="transparent"
            fundoAtivo={cores.superficie2}
          />
        </View>
      ))}
      <BotaoTexto titulo="Outro padrão" icone="add" aoTocar={() => setPadroes((l) => [...l, { tipo: "prefixo", texto: "" }])} />
      <Text style={e.dica}>
        Só letras e números contam (&quot;Cia dos Calçados&quot; vira CIADOSCALCADOS). Quando dois padrões reconhecem a
        mesma compra, vale o mais longo.
      </Text>

      {padroesMudaram && <PreviaPadroes resultado={resultado} carregando={conferindo} />}

      <View style={e.acoes}>
        {!nova && <Botao tipo="secundario" perigo titulo="Excluir" desativado={enviando} aoTocar={excluir} />}
        <Botao titulo={nova ? "Criar" : "Salvar"} desativado={enviando || !!resultado?.conflitos.length} aoTocar={salvar} />
      </View>

      {!nova && outras.length > 0 && (
        <View style={{ gap: 10, marginTop: 8 }}>
          <Seletor
            rotulo="Juntar outra loja nesta (ex.: a mesma loja cadastrada duas vezes)"
            valor={origemId}
            opcoes={outras.map((l) => ({ valor: l.id, rotulo: l.nome }))}
            vazio="Escolher loja…"
            aoEscolher={setOrigemId}
          />
          <Botao tipo="secundario" icone="merge" titulo="Juntar" desativado={!origemId || enviando} aoTocar={juntar} />
        </View>
      )}
    </Dialogo>
  );
}
