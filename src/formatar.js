// Formatação para exibir (mesmas regras do fatura-web). Valores chegam da API em
// centavos, com o sinal do OFX: negativo = gasto, positivo = estorno/crédito. Na tela,
// gasto aparece sem sinal e crédito com "+".
// Sem Intl: o formato é montado à mão para não depender do suporte do Hermes.

/** 123456 -> "R$ 1.234,56" (sem sinal) */
function reais(centavosAbsolutos) {
  const inteiro = Math.floor(centavosAbsolutos / 100);
  const centavos = String(centavosAbsolutos % 100).padStart(2, "0");
  return `R$ ${String(inteiro).replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${centavos}`;
}

/** -1234 -> "R$ 12,34"; 1234 -> "+ R$ 12,34" */
export function dinheiro(centavos) {
  if (centavos == null) return "—";
  const texto = reais(Math.abs(Math.round(centavos)));
  return centavos > 0 ? `+ ${texto}` : texto;
}

/** Valor absoluto, sem sinal (para totais de gasto). */
export const dinheiroAbsoluto = (centavos) => reais(Math.abs(Math.round(centavos ?? 0)));

/** "12,34" / "12.34" / "1.234,56" -> 1234 centavos (ou null se inválido). */
export function lerDinheiro(texto) {
  let t = String(texto ?? "").trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

/** 1234 -> "12,34" (para preencher o campo de valor). */
export const valorParaCampo = (centavos) => (Math.abs(centavos) / 100).toFixed(2).replace(".", ",");

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "2026-11" -> "nov/2026" */
export function competenciaCurta(competencia) {
  const [ano, mes] = String(competencia).split("-").map(Number);
  return MESES[mes - 1] ? `${MESES[mes - 1]}/${ano}` : competencia;
}

/** "2026-11" -> "Novembro de 2026" */
export function competenciaLonga(competencia) {
  const [ano, mes] = String(competencia).split("-").map(Number);
  const nome = MESES_LONGOS[mes - 1];
  return nome ? `${nome[0].toUpperCase()}${nome.slice(1)} de ${ano}` : competencia;
}

/** "2026-11" + 1 -> "2026-12"; "2026-01" - 1 -> "2025-12" */
export function somarMes(competencia, n) {
  const [ano, mes] = String(competencia).split("-").map(Number);
  const total = ano * 12 + (mes - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** "2026-11-06" -> "06/11"; com ano: "06/11/2026" */
export function dataCurta(data, { comAno = false } = {}) {
  const [ano, mes, dia] = String(data ?? "").split("-");
  if (!dia) return "";
  return comAno ? `${dia}/${mes}/${ano}` : `${dia}/${mes}`;
}

/** "06/11/2026" (ou "6/11/26") -> "2026-11-06", ou null se não for uma data válida. */
export function lerData(texto) {
  const m = String(texto ?? "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (!m) return null;
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const ano = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const d = new Date(ano, mes - 1, dia);
  if (d.getFullYear() !== ano || d.getMonth() !== mes - 1 || d.getDate() !== dia) return null;
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

const dois = (n) => String(n).padStart(2, "0");

/** ISO -> "21/11/2026 às 14:32" (fuso do aparelho) */
export function dataHora(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} às ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

/** Hoje no formato AAAA-MM-DD (fuso do aparelho). */
export function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** Mesma normalização da API: maiúsculas, sem acentos, só A-Z e 0-9. */
export function normalizar(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
