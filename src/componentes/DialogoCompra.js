// Detalhe e edição de uma compra: apelido, loja escolhida à mão e exclusão.
// Funciona offline: a alteração aparece na hora e vai para o servidor quando der.
// Data e valor só mudam em compras digitadas à mão (as do OFX voltariam ao original
// na próxima importação). Quem usa passa key={id da compra}: o estado recomeça a cada uma.
import { useState } from "react";
import { Text, View } from "react-native";
import { avisar } from "../estado/aviso";
import { alterarCompra, excluirCompra, useDados } from "../estado/dados";
import { useEstilos } from "../estilos";
import { dataCurta, dinheiro, dinheiroAbsoluto, lerData, lerDinheiro, valorParaCampo } from "../formatar";
import Botao from "./Botao";
import { BotaoTexto, CampoRotulado, confirmar, Detalhe, Dialogo, Opcao, Seletor } from "./comuns";

export default function DialogoCompra({ compra, aoFechar, aoVerLojas }) {
  const { e } = useEstilos();
  const { lojas, nomeDoCartao } = useDados();

  const [descricao, setDescricao] = useState(compra?.descricao ?? "");
  const [lojaId, setLojaId] = useState(compra?.lojaManual ? compra.lojaId : "");
  const [data, setData] = useState(compra ? dataCurta(compra.data, { comAno: true }) : "");
  const [valor, setValor] = useState(compra ? valorParaCampo(compra.valor) : "");
  const [estorno, setEstorno] = useState(compra ? compra.valor > 0 : false);

  if (!compra) return null;
  const manual = compra.origem === "manual";

  const opcoesLoja = [
    { valor: "", rotulo: `Automática${!compra.lojaManual ? `: ${compra.loja?.nome ?? "nenhuma"}` : ""}` },
    ...lojas.map((l) => ({ valor: l.id, rotulo: l.nome })),
  ];

  /** Só os campos que mudaram. */
  function alteracoes() {
    const campos = {};
    const novaDescricao = descricao.trim() || null;
    if (novaDescricao !== (compra.descricao ?? null)) campos.descricao = novaDescricao;

    const escolhida = lojaId || null;
    if (escolhida && (escolhida !== compra.lojaId || !compra.lojaManual)) campos.lojaId = escolhida;
    if (!escolhida && compra.lojaManual) campos.lojaId = null;

    if (manual) {
      const novaData = lerData(data);
      if (!novaData) throw new Error("Informe a data como 06/11/2026.");
      if (novaData !== compra.data) campos.data = novaData;
      const centavos = lerDinheiro(valor);
      if (!centavos) throw new Error("Informe um valor válido, como 12,34.");
      const novoValor = estorno ? centavos : -centavos;
      if (novoValor !== compra.valor) campos.valor = novoValor;
    }
    return campos;
  }

  function salvar() {
    let campos;
    try {
      campos = alteracoes();
    } catch (erro) {
      return avisar(erro.message, "erro");
    }
    if (!Object.keys(campos).length) return aoFechar();
    alterarCompra(compra.id, campos);
    aoFechar();
    avisar("Compra alterada.");
  }

  async function excluir() {
    const aviso = compra.origem === "ofx" ? "\n\nEla volta se o mesmo arquivo OFX for importado de novo." : "";
    const ok = await confirmar(
      "Excluir compra",
      `Excluir a compra ${compra.descricao || compra.nomeEstabelecimento} (${dinheiroAbsoluto(compra.valor)})?${aviso}`,
      { botao: "Excluir", perigo: true }
    );
    if (!ok) return;
    excluirCompra(compra.id);
    aoFechar();
    avisar("Compra excluída.");
  }

  return (
    <Dialogo visivel titulo="Compra" aoFechar={aoFechar}>
      <View style={e.detalhes}>
        <Detalhe rotulo="Estabelecimento">{compra.nomeEstabelecimento}</Detalhe>
        {!manual && <Detalhe rotulo="Data">{dataCurta(compra.data, { comAno: true })}</Detalhe>}
        {!manual && (
          <Detalhe rotulo="Valor" estiloValor={compra.valor > 0 && e.credito}>
            {dinheiro(compra.valor)}
          </Detalhe>
        )}
        {compra.parcela && (
          <Detalhe rotulo="Parcela">
            {compra.parcela.numero} de {compra.parcela.total}
          </Detalhe>
        )}
        <Detalhe rotulo="Cartão">{nomeDoCartao(compra.cartaoId)}</Detalhe>
        <Detalhe rotulo="Origem">{manual ? "digitada à mão" : "arquivo OFX"}</Detalhe>
      </View>

      {manual && (
        <>
          <CampoRotulado rotulo="Data" value={data} onChangeText={setData} placeholder="DD/MM/AAAA" keyboardType="numbers-and-punctuation" maxLength={10} />
          <View style={e.campoLinha}>
            <CampoRotulado rotulo="Valor (R$)" value={valor} onChangeText={setValor} keyboardType="decimal-pad" style={{ flex: 1 }} />
            <Opcao texto="Estorno (crédito)" marcada={estorno} aoTrocar={setEstorno} estilo={{ marginBottom: 2 }} />
          </View>
        </>
      )}

      <CampoRotulado
        rotulo="Apelido"
        value={descricao}
        onChangeText={setDescricao}
        maxLength={80}
        placeholder={compra.loja?.nome || compra.nomeEstabelecimento}
        autoCapitalize="characters"
      />

      <Seletor rotulo="Loja" valor={lojaId} opcoes={opcoesLoja} aoEscolher={setLojaId} />
      <Text style={e.dica}>
        A categoria vem da loja. &quot;Automática&quot; usa os padrões das lojas; escolher uma loja aqui vale só para esta compra.
      </Text>
      {compra.pendente && aoVerLojas && (
        <BotaoTexto
          titulo="Ver sugestões de loja"
          icone="storefront"
          aoTocar={() => {
            aoFechar();
            aoVerLojas();
          }}
        />
      )}

      <View style={e.acoes}>
        <Botao tipo="secundario" perigo titulo="Excluir" aoTocar={excluir} />
        <Botao titulo="Salvar" aoTocar={salvar} />
      </View>
    </Dialogo>
  );
}
