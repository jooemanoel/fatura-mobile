// Componente raiz: escolhe a tela pela sessão e pela navegação (pilha de telas, que faz
// o papel do "#/..." da versão web). O botão "voltar" do Android desempilha.
import { NavigationBar } from "expo-navigation-bar";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useCallback, useEffect, useState } from "react";
import { BackHandler, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Aviso from "./src/componentes/Aviso";
import BarraSuperior from "./src/componentes/BarraSuperior";
import { confirmar } from "./src/componentes/comuns";
import { apagarDoAparelho, encerrar, iniciar, obterAEnviar, useDados } from "./src/estado/dados";
import { encerrarSessao, useUsuario } from "./src/estado/sessao";
import { useEstilos } from "./src/estilos";
import { competenciaCurta, plural } from "./src/formatar";
import TelaFatura from "./src/telas/TelaFatura";
import TelaFaturas from "./src/telas/TelaFaturas";
import TelaImportar from "./src/telas/TelaImportar";
import TelaInicio from "./src/telas/TelaInicio";
import TelaLogin from "./src/telas/TelaLogin";
import TelaLojas from "./src/telas/TelaLojas";

// Rotas: { tela: "inicio", mes? } | { tela: "faturas" } | { tela: "fatura", id }
//        | { tela: "importar" } | { tela: "lojas", aba: "sugestoes" | "todas" | "ignoradas" }
const INICIO = [{ tela: "inicio", mes: null }];

export default function App() {
  return (
    <SafeAreaProvider>
      <Fatura />
    </SafeAreaProvider>
  );
}

function Fatura() {
  const { cores, e } = useEstilos();
  const usuario = useUsuario();
  const { faturas, nomeDoCartao } = useDados();

  const [pilha, setPilha] = useState(INICIO);
  const rota = pilha[pilha.length - 1];

  const ir = useCallback((destino) => setPilha((p) => [...p, destino]), []);
  const substituir = useCallback((destino) => setPilha((p) => [...p.slice(0, -1), destino]), []);

  useEffect(() => {
    if (pilha.length < 2) return;
    const assinatura = BackHandler.addEventListener("hardwareBackPress", () => {
      setPilha((p) => p.slice(0, -1));
      return true;
    });
    return () => assinatura.remove();
  }, [pilha.length]);

  // Ao entrar (ou abrir o app já logado), mostra o que o aparelho guardou e sincroniza.
  // Se a sessão vence, os dados somem da tela mas continuam no aparelho (com as alterações
  // ainda não enviadas): ao entrar de novo com o mesmo usuário, voltam.
  const usuarioId = usuario?.id ?? null;
  useEffect(() => {
    encerrar();
    if (usuarioId) iniciar(usuarioId);
  }, [usuarioId]);

  // Entrou, saiu ou a sessão expirou: a navegação recomeça no início.
  const [donoDaPilha, setDonoDaPilha] = useState(usuarioId);
  if (donoDaPilha !== usuarioId) {
    setDonoDaPilha(usuarioId);
    setPilha(INICIO);
  }

  // Cor da janela nativa (aparece atrás do app em transições e ao girar a tela).
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(cores.fundo).catch(() => {});
  }, [cores.fundo]);

  /** Atalhos da barra: o início limpa a pilha; as outras telas entram por cima. */
  function irPelaBarra(tela) {
    if (tela === "inicio") return setPilha(INICIO);
    if (rota.tela === tela) return;
    ir(tela === "lojas" ? { tela, aba: "sugestoes" } : { tela });
  }

  /** Sair apaga do aparelho os dados desta conta. */
  async function sair() {
    const n = obterAEnviar();
    const texto = n
      ? `${plural(n, "alteração ainda não foi enviada", "alterações ainda não foram enviadas")} ao servidor ` +
        "e vai se perder. Sair mesmo assim?"
      : "As faturas guardadas neste aparelho são apagadas (voltam ao entrar de novo, com internet).";
    if (!(await confirmar("Sair", texto, { botao: "Sair", perigo: !!n }))) return;
    const id = usuario.id;
    encerrarSessao();
    await apagarDoAparelho(id);
  }

  const abrirFatura = (id) => ir({ tela: "fatura", id });
  const verLojas = () => ir({ tela: "lojas", aba: "sugestoes" });

  let titulo = "Fatura";
  let tela;
  if (!usuario) {
    tela = <TelaLogin />;
  } else if (rota.tela === "faturas") {
    titulo = "Faturas";
    tela = <TelaFaturas aoAbrirFatura={abrirFatura} aoImportar={() => ir({ tela: "importar" })} />;
  } else if (rota.tela === "fatura") {
    const f = faturas?.find((x) => x.id === rota.id);
    titulo = f ? `${nomeDoCartao(f.cartaoId)} · ${competenciaCurta(f.competencia)}` : "Fatura";
    tela = (
      <TelaFatura
        key={rota.id}
        id={rota.id}
        aoVerLojas={verLojas}
        aoExcluida={() => setPilha((p) => (p.length > 1 ? p.slice(0, -1) : [{ tela: "faturas" }]))}
      />
    );
  } else if (rota.tela === "importar") {
    titulo = "Importar OFX";
    tela = <TelaImportar aoAbrirFatura={abrirFatura} />;
  } else if (rota.tela === "lojas") {
    titulo = "Lojas";
    tela = <TelaLojas aba={rota.aba} aoTrocarAba={(aba) => substituir({ tela: "lojas", aba })} />;
  } else {
    titulo = usuario.nome;
    tela = (
      <TelaInicio
        mes={rota.mes}
        aoTrocarMes={(mes) => substituir({ tela: "inicio", mes })}
        aoAbrirFatura={abrirFatura}
        aoImportar={() => ir({ tela: "importar" })}
        aoVerLojas={verLojas}
      />
    );
  }

  return (
    <View style={e.app}>
      {/* A barra superior é escura nos dois temas: ícones da barra de status sempre claros. */}
      <StatusBar style="light" />
      <NavigationBar style={cores.escuro ? "light" : "dark"} />

      <BarraSuperior titulo={titulo} logado={!!usuario} tela={usuario ? rota.tela : null} aoIr={irPelaBarra} aoSair={sair} />
      {tela}
      <Aviso />
    </View>
  );
}
