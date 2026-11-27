// Início: o mês (competência = mês de vencimento) com as faturas de todos os cartões
// somadas, o gasto por categoria e as compras. Trocar de mês não pede nada ao servidor.
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import BotaoIcone from "../componentes/BotaoIcone";
import Icone from "../componentes/Icone";
import ResumoCompras from "../componentes/ResumoCompras";
import { sincronizar, useDados } from "../estado/dados";
import { useEstilos } from "../estilos";
import { competenciaLonga, dinheiro, plural } from "../formatar";
import Pagina from "./Pagina";

export default function TelaInicio({ mes, aoTrocarMes, aoAbrirFatura, aoImportar, aoVerLojas }) {
  const { cores, e } = useEstilos();
  const { compras: todas, faturas, nomeDoCartao, quantidadeSugestoes } = useDados();

  const competencias = useMemo(
    () => [...new Set((faturas ?? []).map((f) => f.competencia))].sort().reverse(),
    [faturas]
  );
  const mesAtual = mes && competencias.includes(mes) ? mes : competencias[0] ?? null;
  const indice = competencias.indexOf(mesAtual);
  const anterior = competencias[indice + 1] ?? null;
  const seguinte = indice > 0 ? competencias[indice - 1] : null;

  const doMes = useMemo(() => (faturas ?? []).filter((f) => f.competencia === mesAtual), [faturas, mesAtual]);
  const compras = useMemo(() => {
    const ids = new Set(doMes.map((f) => f.id));
    return todas.filter((c) => ids.has(c.faturaId));
  }, [todas, doMes]);

  if (faturas === null) {
    return (
      <Pagina aoAtualizar={sincronizar}>
        <Text style={e.textoVazio}>Carregando faturas…</Text>
      </Pagina>
    );
  }

  if (!faturas.length) {
    return (
      <Pagina aoAtualizar={sincronizar}>
        <View style={[e.cartao, e.vazio]}>
          <Pressable style={e.botaoRedondo} onPress={aoImportar} accessibilityRole="button" accessibilityLabel="Importar OFX">
            <Icone nome="upload_file" cor={cores.sobreDestaque} />
          </Pressable>
          <Text style={e.textoVazio}>
            Nenhuma fatura ainda. Baixe o OFX da fatura do cartão no site do banco e importe pelo botão acima.
          </Text>
        </View>
      </Pagina>
    );
  }

  const botaoMes = { cor: cores.texto, fundo: "transparent", fundoAtivo: cores.superficie2 };

  return (
    <Pagina aoAtualizar={sincronizar}>
      <View style={e.navegacaoMes}>
        <BotaoIcone icone="chevron_left" rotulo="Mês anterior" desativado={!anterior} aoTocar={() => aoTrocarMes(anterior)} {...botaoMes} />
        <Text style={e.mes} accessibilityRole="header">
          {competenciaLonga(mesAtual)}
        </Text>
        <BotaoIcone icone="chevron_right" rotulo="Mês seguinte" desativado={!seguinte} aoTocar={() => aoTrocarMes(seguinte)} {...botaoMes} />
      </View>

      <View style={e.linhas}>
        {doMes.map((f, i) => (
          <Pressable
            key={f.id}
            onPress={() => aoAbrirFatura(f.id)}
            accessibilityRole="button"
            style={({ pressed }) => [e.linhaPrincipal, i > 0 && e.linhaSeparada, pressed && e.linhaPressionada]}
          >
            <Icone nome="credit_card" cor={cores.destaque} />
            <View style={e.linhaTexto}>
              <Text style={e.nome} numberOfLines={1}>
                {nomeDoCartao(f.cartaoId)}
              </Text>
              <Text style={e.sub}>
                {plural(f.quantidade, "compra", "compras")} · fatura {f.situacao}
              </Text>
            </View>
            <Text style={e.valor}>{dinheiro(f.totalCompras)}</Text>
            <Icone nome="chevron_right" cor={cores.textoSuave} />
          </Pressable>
        ))}
      </View>

      {quantidadeSugestoes > 0 && (
        <Pressable onPress={aoVerLojas} accessibilityRole="button" style={({ pressed }) => [e.cartao, e.avisoLojas, pressed && e.pressionado]}>
          <Icone nome="storefront" cor={cores.alerta} />
          <Text style={[e.texto, { flex: 1 }]}>
            {plural(quantidadeSugestoes, "compra está", "compras estão")} sem loja (e sem categoria).{" "}
            <Text style={[e.negrito, { color: cores.destaque }]}>Ver sugestões</Text>
          </Text>
        </Pressable>
      )}

      <ResumoCompras compras={compras} mostrarCartao={doMes.length > 1} aoVerLojas={aoVerLojas} />
    </Pagina>
  );
}
