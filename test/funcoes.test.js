// Testes das funções puras do app (rodam no Node: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { dinheiro, dataHora, lerData, lerDinheiro, normalizar, somarMes, valorParaCampo } from "../src/formatar.js";
import { decodificarWindows1252 } from "../src/servicos/windows1252.js";
import { criarNucleo, visao } from "../src/sincronizacao/nucleo.js";

test("dinheiro: gasto sem sinal, crédito com +, milhar com ponto", () => {
  assert.equal(dinheiro(-1234), "R$ 12,34");
  assert.equal(dinheiro(1234), "+ R$ 12,34");
  assert.equal(dinheiro(-123456789), "R$ 1.234.567,89");
  assert.equal(dinheiro(0), "R$ 0,00");
  assert.equal(dinheiro(-5), "R$ 0,05");
  assert.equal(dinheiro(null), "—");
});

test("lerDinheiro e valorParaCampo", () => {
  assert.equal(lerDinheiro("12,34"), 1234);
  assert.equal(lerDinheiro("1.234,56"), 123456);
  assert.equal(lerDinheiro("R$ 7"), 700);
  assert.equal(lerDinheiro("abc"), null);
  assert.equal(valorParaCampo(-1234), "12,34");
});

test("lerData aceita DD/MM/AAAA e recusa datas impossíveis", () => {
  assert.equal(lerData("06/11/2026"), "2026-11-06");
  assert.equal(lerData("6/1/26"), "2026-01-06");
  assert.equal(lerData("31/02/2026"), null);
  assert.equal(lerData("2026-11-06"), null);
});

test("somarMes atravessa o ano", () => {
  assert.equal(somarMes("2026-12", 1), "2027-01");
  assert.equal(somarMes("2026-01", -1), "2025-12");
});

test("dataHora no formato da versão web", () => {
  assert.match(dataHora("2026-11-21T14:32:00"), /^21\/11\/2026 às 14:32$/);
});

test("normalizar tira acentos e tudo que não é A-Z/0-9", () => {
  assert.equal(normalizar("Cia dos Calçados"), "CIADOSCALCADOS");
});

test("windows-1252: acentos e os caracteres de 0x80–0x9F", () => {
  // "Próxima CARTÃO €" em windows-1252
  const bytes = Uint8Array.from([0x50, 0x72, 0xf3, 0x78, 0x69, 0x6d, 0x61, 0x20, 0x43, 0x41, 0x52, 0x54, 0xc3, 0x4f, 0x20, 0x80]);
  assert.equal(decodificarWindows1252(bytes), "Próxima CARTÃO €");
  assert.equal(decodificarWindows1252(new Uint8Array(20000).fill(0x41)).length, 20000);
});

test("núcleo: compra criada offline aparece na hora e vai na próxima sincronização", async () => {
  const guardado = new Map();
  const armazem = { ler: (k) => guardado.get(k) ?? null, gravar: (k, v) => guardado.set(k, v), apagar: (k) => guardado.delete(k) };
  let online = false;
  const enviadas = [];
  const api = {
    async enviarOperacoes(ops) {
      if (!online) throw Object.assign(new Error("sem rede"), { status: 0 });
      enviadas.push(...ops);
      return { resultados: ops.map((o) => ({ id: o.id, ok: true })) };
    },
    async buscarMudancas() {
      if (!online) throw Object.assign(new Error("sem rede"), { status: 0 });
      return { agora: "2026-11-27T00:00:00Z", completa: true, cartoes: [], faturas: [{ id: "f1", cartaoId: "c1", competencia: "2026-11" }], compras: [], lojas: [] };
    },
  };
  const nucleo = criarNucleo({ armazem, api });
  await nucleo.abrir("ANA");
  await nucleo.sincronizar();
  assert.equal(nucleo.estado().situacao, "offline");

  nucleo.enfileirar({ tipo: "criarCompra", compraId: "x1", faturaId: "f1", data: "2026-11-06", valor: -500, descricao: "feira" });
  assert.equal(nucleo.estado().compras.x1.nomeEstabelecimento, "FEIRA");
  assert.equal(guardado.get("extrato:ANA").fila.length, 1);

  online = true;
  await nucleo.sincronizar();
  assert.equal(enviadas.length, 1);
  assert.equal(nucleo.estado().fila.length, 0);
  assert.equal(nucleo.estado().situacao, "online");
});

test("visao recalcula o total da fatura com a fila", () => {
  const base = { faturas: { f1: { id: "f1", cartaoId: "c1" } }, compras: { a: { id: "a", faturaId: "f1", valor: -1000 } } };
  const v = visao(base, [{ tipo: "excluirCompra", compraId: "a" }]);
  assert.equal(v.faturas.f1.totalCompras, 0);
});
