// Uma fatura: totais, conferência com o banco, pagamento, histórico de importações,
// gasto por categoria e as compras. Permite digitar uma compra à mão e excluir a fatura.
// Tudo vem do aparelho (modo offline); os totais já incluem o que ainda não foi enviado.
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import Botao from "../componentes/Botao";
import { CampoRotulado, Conferencia, confirmar, Detalhe, Dialogo, Opcao, Recolhivel } from "../componentes/comuns";
import ResumoCompras from "../componentes/ResumoCompras";
import { avisar, avisarErro } from "../estado/aviso";
import { criarCompra, sincronizar, useDados } from "../estado/dados";
import { useEstilos } from "../estilos";
import { competenciaLonga, dataCurta, dataHora, dinheiro, hoje, lerData, lerDinheiro, plural } from "../formatar";
import * as api from "../servicos/api";
import Pagina from "./Pagina";

export default function TelaFatura({ id, aoExcluida, aoVerLojas }) {
  const { e } = useEstilos();
  const { compras: todas, faturas, nomeDoCartao } = useDados();
  const [nova, setNova] = useState(null); // { data, valor, descricao, estorno } com o diálogo aberto

  const fatura = faturas?.find((f) => f.id === id) ?? null;
  const compras = useMemo(() => todas.filter((c) => c.faturaId === id), [todas, id]);

  if (faturas !== null && !fatura) {
    return (
      <Pagina aoAtualizar={sincronizar}>
        <View style={[e.cartao, e.vazio]}>
          <Text style={e.textoVazio}>Fatura não encontrada. Ela pode ter sido excluída.</Text>
        </View>
      </Pagina>
    );
  }
  if (!fatura) {
    return (
      <Pagina aoAtualizar={sincronizar}>
        <Text style={e.textoVazio}>Carregando fatura…</Text>
      </Pagina>
    );
  }

  const conferencia =
    fatura.situacao === "fechada" && fatura.totalBanco != null
      ? { confere: fatura.totalBanco === fatura.totalCompras, diferenca: fatura.totalCompras - fatura.totalBanco }
      : null;
  const periodo = fatura.inicio
    ? `${dataCurta(fatura.inicio, { comAno: true })} a ${dataCurta(fatura.fim, { comAno: true })}`
    : "";

  /** Precisa de internet: a fatura e as compras somem do servidor e, em seguida, do aparelho. */
  async function excluirFatura() {
    const ok = await confirmar(
      "Excluir fatura",
      `Excluir a fatura ${competenciaLonga(fatura.competencia)} de ${nomeDoCartao(fatura.cartaoId)} ` +
        `e as ${plural(compras.length, "compra", "compras")} dela?\n\n` +
        "Apelidos e lojas escolhidas à mão nessas compras se perdem. Importar o arquivo de novo recria a fatura.",
      { botao: "Excluir", perigo: true }
    );
    if (!ok) return;
    try {
      await api.excluirFatura(fatura.id);
      aoExcluida();
      await sincronizar();
      avisar("Fatura excluída.");
    } catch (erro) {
      avisarErro(erro);
    }
  }

  /** Funciona offline: a compra aparece na hora e vai para o servidor quando der. */
  function criar() {
    const data = lerData(nova.data);
    if (!data) return avisar("Informe a data como 06/11/2026.", "erro");
    const centavos = lerDinheiro(nova.valor);
    if (!centavos) return avisar("Informe um valor válido, como 12,34.", "erro");
    if (!nova.descricao.trim()) return avisar("Informe a descrição.", "erro");
    criarCompra({ faturaId: fatura.id, data, valor: nova.estorno ? centavos : -centavos, descricao: nova.descricao });
    setNova(null);
    avisar("Compra incluída.");
  }

  const mudar = (campos) => setNova((n) => ({ ...n, ...campos }));

  return (
    <Pagina aoAtualizar={sincronizar}>
      <View style={e.cartao}>
        <View style={e.topoFatura}>
          <View style={{ flex: 1 }}>
            <Text style={e.tituloCartao} accessibilityRole="header">
              {competenciaLonga(fatura.competencia)}
            </Text>
            <Text style={e.sub}>
              {nomeDoCartao(fatura.cartaoId)} · final {fatura.cartaoId.slice(-4)}
            </Text>
          </View>
          <Text style={fatura.situacao === "aberta" ? e.chipAberta : e.chip}>{fatura.situacao}</Text>
        </View>

        <View style={e.detalhes}>
          <Detalhe rotulo="Total das compras" estiloValor={e.destaqueValor}>
            {dinheiro(fatura.totalCompras)}
          </Detalhe>
          {fatura.totalBanco != null && <Detalhe rotulo="Total do banco">{dinheiro(fatura.totalBanco)}</Detalhe>}
          {!!periodo && <Detalhe rotulo="Compras de">{periodo}</Detalhe>}
          {fatura.pagamento && (
            <Detalhe rotulo="Pagamento">
              {dinheiro(-Math.abs(fatura.pagamento.valor))} em {dataCurta(fatura.pagamento.data, { comAno: true })}
            </Detalhe>
          )}
        </View>

        {conferencia?.confere && <Conferencia ok>O total das compras confere com o do banco.</Conferencia>}
        {conferencia && !conferencia.confere && (
          <Conferencia>
            Diferença de {dinheiro(-Math.abs(conferencia.diferenca))} em relação ao banco. Pode ser uma compra excluída
            ou digitada à mão.
          </Conferencia>
        )}
        {fatura.situacao === "aberta" && (
          <Text style={[e.dica, { marginBottom: 8 }]}>
            Fatura aberta: importe o arquivo de novo para trazer as compras novas. Quando ela fechar, importe o arquivo
            da fatura fechada para conferir o total.
          </Text>
        )}

        {fatura.importacoes?.length > 0 && (
          <Recolhivel titulo={`Importações (${fatura.importacoes.length})`}>
            {[...fatura.importacoes].reverse().map((i, n) => (
              <Text key={n} style={e.itemLista}>
                <Text style={e.sub}>{dataHora(i.em)} </Text>
                {i.situacao}: {plural(i.novas, "nova", "novas")}, {i.existentes} já existentes
                {i.movidas ? `, ${i.movidas} movidas` : ""}
                {i.ausentes ? `, ${i.ausentes} ausentes` : ""}
                {i.removidas ? ` (${i.removidas} removidas)` : ""}
              </Text>
            ))}
          </Recolhivel>
        )}

        <View style={[e.acoes, { marginTop: 4 }]}>
          <Botao tipo="secundario" perigo icone="delete" titulo="Excluir fatura" aoTocar={excluirFatura} />
          <Botao
            tipo="secundario"
            icone="add"
            titulo="Compra à mão"
            aoTocar={() => setNova({ data: dataCurta(hoje(), { comAno: true }), valor: "", descricao: "", estorno: false })}
          />
        </View>
      </View>

      <ResumoCompras compras={compras} aoVerLojas={aoVerLojas} />

      <Dialogo visivel={!!nova} titulo="Compra à mão" aoFechar={() => setNova(null)}>
        {nova && (
          <>
            <Text style={e.dica}>Para lançamentos que não vieram no OFX (por exemplo, vistos só no PDF da fatura).</Text>
            <CampoRotulado
              rotulo="Descrição"
              value={nova.descricao}
              onChangeText={(descricao) => mudar({ descricao })}
              maxLength={80}
              autoCapitalize="characters"
              autoFocus
            />
            <CampoRotulado
              rotulo="Data"
              value={nova.data}
              onChangeText={(data) => mudar({ data })}
              placeholder="DD/MM/AAAA"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
            <View style={e.campoLinha}>
              <CampoRotulado
                rotulo="Valor (R$)"
                value={nova.valor}
                onChangeText={(valor) => mudar({ valor })}
                placeholder="0,00"
                keyboardType="decimal-pad"
                style={{ flex: 1 }}
              />
              <Opcao texto="Estorno (crédito)" marcada={nova.estorno} aoTrocar={(estorno) => mudar({ estorno })} estilo={{ marginBottom: 2 }} />
            </View>
            <Botao titulo="Incluir" aoTocar={criar} />
          </>
        )}
      </Dialogo>
    </Pagina>
  );
}
