// Importação de faturas OFX: escolhe um ou mais arquivos no aparelho, mostra a prévia de
// cada um (nada é gravado) e importa depois da confirmação. O arquivo diz o cartão, o mês e
// se a fatura está aberta ou fechada; compras que já estão no banco não entram de novo.
// Precisa de internet (quem lê o OFX é a API).
import { useState } from "react";
import { Text, View } from "react-native";
import Botao from "../componentes/Botao";
import BotaoIcone from "../componentes/BotaoIcone";
import { Conferencia, Opcao, Recolhivel } from "../componentes/comuns";
import Icone from "../componentes/Icone";
import { avisar } from "../estado/aviso";
import { sincronizar } from "../estado/dados";
import { useEstilos } from "../estilos";
import { competenciaLonga, dataCurta, dinheiro, plural, somarMes } from "../formatar";
import * as api from "../servicos/api";
import { escolherOfx } from "../servicos/ofx";
import Pagina from "./Pagina";

const ORIGEM = {
  arquivo: "pelo nome do arquivo",
  datas: "pelas datas das compras: confira",
  informada: "informada por você",
};

let proximaChave = 1;

export default function TelaImportar({ aoAbrirFatura }) {
  const { cores, e } = useEstilos();
  // item: { chave, nomeArquivo, conteudo, competencia, removerAusentes, estado, resumo, erro }
  // estado: carregando | previa | importando | importado | erro
  const [itens, setItens] = useState([]);

  const mudar = (chave, campos) =>
    setItens((lista) => lista.map((i) => (i.chave === chave ? { ...i, ...campos } : i)));

  const corpo = (item) => ({
    nomeArquivo: item.nomeArquivo,
    conteudo: item.conteudo,
    competencia: item.competencia ?? undefined,
    removerAusentes: item.removerAusentes,
  });

  async function previa(item) {
    mudar(item.chave, { estado: "carregando", erro: null });
    try {
      const resumo = await api.previaImportacao(corpo(item));
      mudar(item.chave, { estado: "previa", resumo });
    } catch (erro) {
      mudar(item.chave, { estado: "erro", erro: erro.message });
    }
  }

  async function escolher() {
    let arquivos;
    try {
      arquivos = await escolherOfx();
    } catch {
      return avisar("Não foi possível abrir os arquivos do aparelho.", "erro");
    }
    const novos = [];
    for (const a of arquivos) {
      if (a.erro) {
        avisar(`${a.nome}: ${a.erro}`, "erro");
        continue;
      }
      novos.push({
        chave: proximaChave++,
        nomeArquivo: a.nome,
        conteudo: a.conteudo,
        competencia: null,
        removerAusentes: false,
        estado: "carregando",
        resumo: null,
        erro: null,
      });
    }
    if (!novos.length) return;
    setItens((lista) => [...lista, ...novos]);
    novos.forEach(previa);
  }

  /** Devolve true se importou. */
  async function importar(item) {
    mudar(item.chave, { estado: "importando" });
    try {
      const resumo = await api.importar(corpo(item));
      mudar(item.chave, { estado: "importado", resumo, conteudo: "" }); // não precisa mais do texto na memória
      return true;
    } catch (erro) {
      mudar(item.chave, { estado: "erro", erro: erro.message });
      return false;
    }
  }

  async function terminar(feitos) {
    await sincronizar(); // traz para o aparelho as faturas e compras importadas
    if (feitos) avisar(`${plural(feitos, "arquivo importado", "arquivos importados")}.`);
  }

  async function importarUm(item) {
    await terminar((await importar(item)) ? 1 : 0);
  }

  const prontos = itens.filter((i) => i.estado === "previa");

  async function importarTodos() {
    let feitos = 0;
    for (const item of prontos) if (await importar(item)) feitos++;
    await terminar(feitos);
  }

  function trocarCompetencia(item, n) {
    const competencia = somarMes(item.resumo.fatura.competencia, n);
    const novo = { ...item, competencia };
    mudar(item.chave, { competencia });
    previa(novo);
  }

  function alternarAusentes(item) {
    const novo = { ...item, removerAusentes: !item.removerAusentes };
    mudar(item.chave, { removerAusentes: novo.removerAusentes });
    previa(novo);
  }

  const remover = (chave) => setItens((lista) => lista.filter((i) => i.chave !== chave));
  const botaoPequeno = { cor: cores.texto, fundo: cores.superficie2, fundoAtivo: cores.borda, tamanho: 40 };

  return (
    <Pagina>
      <View style={[e.cartao, e.vazio]}>
        <Icone nome="upload_file" cor={cores.destaque} tamanho={40} />
        <Text style={[e.textoSuave, { textAlign: "center" }]}>
          Escolha os arquivos <Text style={e.negrito}>.ofx</Text> das faturas do cartão (pode ser mais de um, e a
          fatura aberta quantas vezes quiser). Antes de gravar, o app mostra o que vai entrar.
        </Text>
        <Botao titulo="Escolher arquivos" icone="upload_file" aoTocar={escolher} />
      </View>

      {itens.map((item) => {
        const r = item.resumo;
        const importado = item.estado === "importado";
        const mostrarResumo = r && item.estado !== "carregando" && item.estado !== "erro";
        return (
          <View key={item.chave} style={[e.cartao, { gap: 10 }]}>
            <View style={e.linhaFlex}>
              <Text style={[e.nome, { flex: 1 }]} numberOfLines={2}>
                {item.nomeArquivo}
              </Text>
              {item.estado !== "importando" && (
                <BotaoIcone
                  icone="close"
                  rotulo={`Tirar ${item.nomeArquivo} da lista`}
                  aoTocar={() => remover(item.chave)}
                  cor={cores.textoSuave}
                  fundo="transparent"
                  fundoAtivo={cores.superficie2}
                  tamanho={40}
                />
              )}
            </View>

            {item.estado === "carregando" && <Text style={e.dica}>Lendo o arquivo…</Text>}
            {item.estado === "importando" && <Text style={e.dica}>Importando…</Text>}
            {item.estado === "erro" && (
              <>
                <Conferencia>{item.erro}</Conferencia>
                {!!item.conteudo && (
                  <View style={e.acoes}>
                    <Botao tipo="secundario" titulo="Tentar de novo" aoTocar={() => previa(item)} />
                  </View>
                )}
              </>
            )}

            {mostrarResumo && (
              <>
                <View style={e.topoFatura}>
                  <View style={{ flex: 1 }}>
                    <Text style={e.tituloCartao}>{r.cartao.nome}</Text>
                    <Text style={e.sub}>
                      {r.cartao.novo ? "cartão novo" : "cartão já cadastrado"} ·{" "}
                      {r.fatura.nova ? "fatura nova" : "fatura já existente"}
                    </Text>
                  </View>
                  <Text style={r.fatura.situacao === "aberta" ? e.chipAberta : e.chip}>{r.fatura.situacao}</Text>
                </View>

                {item.estado === "previa" ? (
                  <View>
                    <Text style={e.rotulo}>Mês da fatura (vencimento): {ORIGEM[r.fatura.origemCompetencia]}</Text>
                    <View style={e.linhaFlex}>
                      <BotaoIcone icone="chevron_left" rotulo="Mês anterior" aoTocar={() => trocarCompetencia(item, -1)} {...botaoPequeno} />
                      <Text style={[e.texto, e.negrito, { flex: 1, textAlign: "center" }]}>{competenciaLonga(r.fatura.competencia)}</Text>
                      <BotaoIcone icone="chevron_right" rotulo="Mês seguinte" aoTocar={() => trocarCompetencia(item, 1)} {...botaoPequeno} />
                    </View>
                  </View>
                ) : (
                  <Text style={e.sub}>{competenciaLonga(r.fatura.competencia)}</Text>
                )}

                <View style={{ gap: 4 }}>
                  <Numero n={r.lancamentos} texto="lançamentos no arquivo" />
                  <Numero n={r.novas.length} texto={importado ? "incluídas" : "novas"} />
                  <Numero n={r.existentes} texto="já estavam na fatura" />
                  {r.movidas.length > 0 && (
                    <Numero n={r.movidas.length} texto={importado ? "movidas de outra fatura" : "serão movidas de outra fatura"} />
                  )}
                  {r.emOutraFatura.length > 0 && <Numero n={r.emOutraFatura.length} texto="já estão em outra fatura e ficam lá" />}
                  <Text style={e.texto}>
                    Total da fatura: <Text style={e.negrito}>{dinheiro(r.fatura.totalCompras)}</Text> (
                    {plural(r.fatura.quantidade, "compra", "compras")})
                  </Text>
                </View>

                {r.conferencia?.confere && (
                  <Conferencia ok>Confere com o total do banco ({dinheiro(r.conferencia.totalBanco)}).</Conferencia>
                )}
                {r.conferencia && !r.conferencia.confere && (
                  <Conferencia>
                    Não confere: banco {dinheiro(r.conferencia.totalBanco)}, compras {dinheiro(r.conferencia.totalCompras)}.
                  </Conferencia>
                )}

                {r.pagamento && (
                  <Text style={e.dica}>
                    Pagamento da fatura anterior: {dinheiro(-Math.abs(r.pagamento.valor))} em{" "}
                    {dataCurta(r.pagamento.data, { comAno: true })}
                    {r.pagamento.aplicado ? "" : " (a fatura anterior não foi importada; fica sem registro)"}
                  </Text>
                )}

                {r.ausentes.length > 0 && (
                  <Recolhivel
                    inicial
                    titulo={`${plural(r.ausentes.length, "compra da fatura não está", "compras da fatura não estão")} neste arquivo`}
                  >
                    <Text style={e.dica}>
                      Pode ser um lançamento que o banco tirou entre a fatura aberta e a fechada, ou uma compra que mudou
                      de data. Confira antes de remover.
                    </Text>
                    {r.ausentes.map((c) => (
                      <Text key={c.id} style={e.itemLista}>
                        {dataCurta(c.data)} {c.nomeEstabelecimento} {dinheiro(c.valor)}
                      </Text>
                    ))}
                    {item.estado === "previa" && (
                      <Opcao texto="Remover essas compras ao importar" marcada={item.removerAusentes} aoTrocar={() => alternarAusentes(item)} />
                    )}
                  </Recolhivel>
                )}

                {r.novas.length > 0 && (
                  <Recolhivel titulo={importado ? "Compras incluídas" : "Compras novas"}>
                    {r.novas.map((c) => (
                      <Text key={c.id} style={e.itemLista}>
                        {dataCurta(c.data)} {c.nomeEstabelecimento}
                        {c.parcela ? ` ${c.parcela.numero}/${c.parcela.total}` : ""} {dinheiro(c.valor)}
                      </Text>
                    ))}
                  </Recolhivel>
                )}

                <View style={e.acoes}>
                  {item.estado === "previa" && <Botao titulo="Importar" aoTocar={() => importarUm(item)} />}
                  {importado && <Botao tipo="secundario" titulo="Ver fatura" aoTocar={() => aoAbrirFatura(r.fatura.id)} />}
                </View>
              </>
            )}
          </View>
        );
      })}

      {prontos.length > 1 && (
        <View style={e.acoes}>
          <Botao titulo={`Importar os ${prontos.length} arquivos`} aoTocar={importarTodos} />
        </View>
      )}
    </Pagina>
  );
}

function Numero({ n, texto }) {
  const { e } = useEstilos();
  return (
    <Text style={e.texto}>
      <Text style={e.negrito}>{n}</Text> {texto}
    </Text>
  );
}
