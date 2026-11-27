// Dados compartilhados entre as telas: categorias, cartões, faturas, compras e lojas
// (equivale ao composables/useDados.js do fatura-web).
//
// Ficam guardados no aparelho (modo offline) e são sincronizados com a API pelo núcleo
// (sincronizacao/nucleo.js). As telas leem daqui, com ou sem internet. Alterações de
// compras vão para uma fila e são enviadas assim que der. O que depende da API
// (importar, sugestões e mudanças de loja, excluir fatura, renomear cartão) continua
// pedindo internet, e depois chama sincronizar() para trazer o resultado.
import { AppState } from "react-native";
import * as api from "../servicos/api";
import { armazemDoAparelho } from "../servicos/armazenamento";
import { criarNucleo, novoId as novoIdDeCompra } from "../sincronizacao/nucleo";
import { normalizar, plural } from "../formatar";
import { avisar, avisarErro } from "./aviso";
import { criarLoja, useLoja } from "./loja";
import { renovarToken } from "./sessao";

const NOVA_TENTATIVA = 30_000; // ms entre tentativas, offline ou com alterações por enviar

const nucleo = criarNucleo({
  armazem: armazemDoAparelho,
  api: { buscarMudancas: api.buscarMudancas, enviarOperacoes: api.enviarOperacoes },
  aoMudar: () => loja.definir({ estado: nucleo.estado() }),
  aoRenovarToken: renovarToken,
  aoRecusar: (recusadas) =>
    avisar(
      `${plural(recusadas.length, "alteração não foi aceita", "alterações não foram aceitas")} pelo servidor: ${recusadas[0].motivo}`,
      "erro",
      8000
    ),
});

/** estado: o do núcleo; sugestoes: as sugestões de loja (null = não carregadas ou velhas). */
const loja = criarLoja({ estado: nucleo.estado(), sugestoes: null });

// ---------- grupos ----------

// Grupos extras, além das categorias da API.
export const SEM_LOJA = { id: "sem-loja", nome: "SEM LOJA", icone: "help" };
export const SEM_CATEGORIA = { id: "sem-categoria", nome: "SEM CATEGORIA", icone: "sell" };
export const AVULSAS = { id: "avulsa", nome: "AVULSAS", icone: "block" };

/** Em que grupo a compra aparece no resumo por categoria. */
export function grupoDaCompra(compra) {
  if (compra.loja) return compra.categoria ? compra.categoria : SEM_CATEGORIA.id;
  return compra.ignorado ? AVULSAS.id : SEM_LOJA.id;
}

/** Nome exibido da compra: o apelido, senão a loja, senão o estabelecimento do OFX. */
export const nomeDaCompra = (c) => c.descricao || c.loja?.nome || c.nomeEstabelecimento;

// ---------- dados derivados (recalculados só quando o estado do núcleo muda) ----------

let ultimo = { estado: undefined, dados: null };

function derivar(estado) {
  if (ultimo.estado === estado) return ultimo.dados;

  const lojasPorId = estado.lojas;
  const categorias = estado.categorias;
  const categoriasPorId = new Map(categorias.map((c) => [c.id, c]));

  const dados = {
    categorias,
    cartoes: Object.values(estado.cartoes),
    lojas: Object.values(estado.lojas).sort((a, b) => a.nome.localeCompare(b.nome)),
    /** null = ainda sem dados no aparelho (antes da primeira sincronização). */
    faturas: estado.carregado
      ? Object.values(estado.faturas).sort(
          (a, b) => b.competencia.localeCompare(a.competencia) || a.cartaoId.localeCompare(b.cartaoId)
        )
      : null,
    /** Compras com a loja e a categoria resolvidas (a categoria é sempre a da loja), da mais recente para a mais antiga. */
    compras: Object.values(estado.compras)
      .map((c) => {
        const l = c.lojaId ? lojasPorId[c.lojaId] : null;
        return { ...c, loja: l ? { id: l.id, nome: l.nome } : null, categoria: l?.categoria ?? null };
      })
      .sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id)),
    /** Compras sem loja, contadas no aparelho. */
    quantidadeSugestoes: Object.values(estado.compras).filter((c) => c.pendente).length,
    /** Todos os grupos possíveis, na ordem de exibição. */
    grupos: [...categorias, SEM_CATEGORIA, AVULSAS, SEM_LOJA],
    categoriaPorId: (id) => categoriasPorId.get(id) ?? null,
    nomeDoCartao: (id) => estado.cartoes[id]?.nome ?? `Cartão ${id}`,

    /** "parado" | "sincronizando" | "online" | "offline" | "erro" */
    conexao: estado.situacao,
    erroDeSincronizacao: estado.erro,
    sincronizadoEm: estado.sincronizadoEm,
    aEnviar: estado.fila.length,
  };
  ultimo = { estado, dados };
  return dados;
}

/** Tudo o que as telas leem, atualizado a cada mudança. */
export function useDados() {
  const { estado, sugestoes } = useLoja(loja);
  return { ...derivar(estado), sugestoes };
}

/** Para quem não é componente (ex.: confirmação ao sair). */
export const obterAEnviar = () => loja.obter().estado.fila.length;

// ---------- sugestões de loja (só online, na tela de lojas) ----------

export async function recarregarSugestoes() {
  try {
    loja.definir({ sugestoes: await api.buscarSugestoes() });
  } catch (erro) {
    avisarErro(erro);
  }
}

export const obterSugestoes = () => loja.obter().sugestoes;

/**
 * Atualiza as sugestões com o que a API informou depois de uma mudança de loja ou de ignorados:
 *   { resolvidas: [{ estabelecimento, quantidade, total }], novas }
 * As compras resolvidas saem dos grupos. Se alguma compra voltou a ficar sem loja (novas), ou
 * um estabelecimento aparece em mais de um grupo, relê tudo: aí não dá para acertar localmente.
 */
export function aplicarPendencias(pendencias) {
  const atuais = loja.obter().sugestoes;
  if (!pendencias || !atuais || pendencias.novas) return recarregarSugestoes();
  const resolvidas = new Map(pendencias.resolvidas.map((r) => [r.estabelecimento, r]));
  if (!resolvidas.size) return;

  const afetados = atuais.filter((g) => g.estabelecimentos.some((e) => resolvidas.has(e)));
  const vezes = new Map();
  for (const g of afetados) for (const e of g.estabelecimentos) vezes.set(e, (vezes.get(e) ?? 0) + 1);
  if ([...resolvidas.keys()].some((e) => (vezes.get(e) ?? 0) > 1)) return recarregarSugestoes();

  const novas = atuais.flatMap((g) => {
    const saem = g.estabelecimentos.filter((e) => resolvidas.has(e));
    if (!saem.length) return [g];
    const estabelecimentos = g.estabelecimentos.filter((e) => !resolvidas.has(e));
    const quantidade = g.quantidade - saem.reduce((s, e) => s + resolvidas.get(e).quantidade, 0);
    if (!estabelecimentos.length || quantidade <= 0) return [];
    const total = g.total - saem.reduce((s, e) => s + resolvidas.get(e).total, 0);
    // Exemplos são o nome como veio no OFX ("AMERICANAS F485BA" ~ "AMERICANASF485BA").
    const exemplos = g.exemplos.filter((x) => {
      const n = normalizar(x);
      return estabelecimentos.some((e) => n.startsWith(e) || e.startsWith(n));
    });
    return [{ ...g, estabelecimentos, quantidade, total, exemplos: exemplos.length ? exemplos : g.exemplos }];
  });
  loja.definir({ sugestoes: novas });
}

// ---------- sincronização ----------

/** Envia o que está na fila e traz o que mudou no servidor. */
export const sincronizar = () => nucleo.sincronizar();

let temporizador = null;
function tentarDeNovoMaisTarde() {
  clearInterval(temporizador);
  temporizador = setInterval(() => {
    const { situacao, fila } = loja.obter().estado;
    if (situacao === "offline" || situacao === "erro" || fila.length) sincronizar();
    else clearInterval(temporizador);
  }, NOVA_TENTATIVA);
}

// O app voltou para a frente: sincroniza (faz o papel do "visibilitychange" da versão web).
AppState.addEventListener("change", (situacao) => {
  if (situacao === "active") sincronizar().then(() => loja.obter().estado.fila.length && tentarDeNovoMaisTarde());
});

/** Depois de entrar (ou ao abrir o app já logado): mostra o que está guardado e sincroniza. */
export async function iniciar(usuarioId) {
  loja.definir({ sugestoes: null });
  await nucleo.abrir(usuarioId);
  await sincronizar();
  tentarDeNovoMaisTarde();
}

/** Sessão encerrada (ou vencida): some da memória; o que está guardado no aparelho continua. */
export function encerrar() {
  clearInterval(temporizador);
  loja.definir({ sugestoes: null });
  nucleo.fechar();
}

/** Ao sair da conta: apaga do aparelho os dados e as alterações ainda não enviadas. */
export const apagarDoAparelho = (usuarioId) => nucleo.apagar(usuarioId);

// ---------- alterações de compras (funcionam offline) ----------

function enfileirar(op) {
  nucleo.enfileirar(op);
  sincronizar();
  tentarDeNovoMaisTarde();
}

/** { faturaId, data, valor, descricao } */
export const criarCompra = (dados) => enfileirar({ tipo: "criarCompra", compraId: novoIdDeCompra(), ...dados });
/** campos: { descricao?, lojaId?, data?, valor? } */
export const alterarCompra = (compraId, campos) => enfileirar({ tipo: "alterarCompra", compraId, campos });
export const excluirCompra = (compraId) => enfileirar({ tipo: "excluirCompra", compraId });
