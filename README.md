# Fatura (React Native)

Gastos do cartão de crédito por categoria, a partir das faturas OFX do Banco do Brasil, para
Android. Feito em React Native com Expo (SDK 58). É o equivalente ao
[fatura-web](https://github.com/jooemanoel/fatura-web) (Vue/PWA): usa a mesma API
([fatura-api](https://github.com/jooemanoel/fatura-api)), as mesmas regras de sessão e de
modo offline e as mesmas cores. As regras de negócio estão em
[fatura-api/docs/MODELAGEM.md](https://github.com/jooemanoel/fatura-api/blob/master/docs/MODELAGEM.md).

## Instalação

Baixe o APK da [última release](https://github.com/jooemanoel/fatura-mobile/releases/latest)
direto no celular e abra o arquivo. Requer Android 7.0 ou superior. A conta é a mesma do
fatura-web.

## Comandos

```bash
npm install
npm start          # servidor de desenvolvimento: ler o QR code com o app Expo Go no celular
npm run android    # compila e instala no emulador/celular via USB (precisa do Android SDK)
npm test           # testes das funções puras (formatação, windows-1252, núcleo offline)
npm run lint       # ESLint (regras do Expo)
npm run icones     # regera os ícones e a splash em assets/ (símbolo "receipt_long")
```

### API

Por padrão o app usa a API publicada (`https://fatura-api-jooemanoel.vercel.app`). Para usar
outra (por exemplo, a API rodando no seu computador com `npm run dev:memoria`), copie o
[.env.example](.env.example) para `.env.local` e ajuste `EXPO_PUBLIC_API_URL`. No emulador
Android, o `localhost` do computador é `10.0.2.2`; num celular, use o IP do computador na
rede local. O valor é embutido no app na hora do build. O app nativo não passa pelo CORS:
a API não precisa conhecer a origem dele.

## Telas

A barra superior tem cinco botões, como na versão web: Início, Faturas, Importar OFX,
Lojas (com o número de compras sem loja) e Sair. O botão "voltar" do Android volta para a
tela anterior; puxar a tela para baixo sincroniza.

- **Início**: o mês (competência = mês de vencimento) com as faturas de todos os cartões, o
  gasto por categoria em blocos (tocar filtra a lista) e as compras, com busca.
- **Faturas**: por cartão, com a conferência do total com o banco; o lápis renomeia o cartão.
- **Fatura**: totais, pagamento, histórico de importações, compra digitada à mão e exclusão.
- **Compra** (tocar numa compra): apelido, loja escolhida à mão, exclusão; data e valor só
  nas compras digitadas à mão.
- **Importar OFX**: escolhe um ou mais `.ofx` no aparelho (Downloads, Drive, anexo do
  e-mail), mostra a prévia de cada um e importa depois da confirmação. O mês da fatura é
  corrigido com os botões ‹ ›.
- **Lojas**: sugestões (compras sem loja agrupadas, com prévia do padrão), lojas
  cadastradas (criar, editar padrões, juntar, excluir) e estabelecimentos ignorados.

## Modo offline

O mesmo núcleo do fatura-web ([src/sincronizacao/nucleo.js](src/sincronizacao/nucleo.js),
copiado de lá; só o gerador de ids mudou, porque o Hermes nem sempre tem `crypto`):

- Cartões, faturas, compras e lojas ficam guardados no aparelho, por usuário
  (`expo-sqlite/kv-store`, sem o limite de 5 MB do `localStorage`). Ao abrir, o app mostra
  o que está guardado e busca só o que mudou (`GET /sincronizacao?desde=`).
- Criar, alterar e excluir compras funciona sem internet: a alteração aparece na hora e entra
  numa fila, enviada a `POST /sincronizacao` quando a conexão voltar (a cada 30 s, ao voltar
  para o app ou puxando a tela).
- Importar, sugestões e mudanças de loja, excluir fatura e renomear cartão precisam de internet.
- Sem conexão, aparece o chip *Offline* na barra e a faixa com a hora dos dados.
- **Sair** apaga do aparelho os dados da conta (com aviso se houver alterações não enviadas).
  Se a sessão só vencer, os dados ficam e voltam ao entrar de novo.

## Aviso de versão nova

Ao abrir e ao voltar para o app (no máximo uma vez por hora), o app consulta a release
marcada como *Latest* neste repositório. Se a versão dela for maior que a do `app.json`,
aparece um cartão com o botão **Atualizar agora**: o app baixa o APK sozinho (sem passar pelo
navegador, cujo download às vezes trava em 100%) e abre o instalador do Android. Na primeira vez,
o Android pede para permitir que o Fatura instale apps (permissão `REQUEST_INSTALL_PACKAGES`).
Se o download falhar, o botão passa a abrir o APK no navegador. Por isso, ao lançar uma versão, a tag da
release deve ser `vX.Y.Z` igual ao `version` do `app.json`, com o `.apk` anexado (aumente
também o `android.versionCode`).

## Gerar o APK

```bash
npm run apk:local
# APK em android/app/build/outputs/apk/release/app-release.apk
```

Requisitos e detalhes iguais aos do [listas-mobile](https://github.com/jooemanoel/listas-mobile#gerar-o-apk):
JDK 17 a 21, Android SDK com `cmake/3.31.6` e caminhos longos ativos no Windows. O
`prebuild --clean` recria a pasta `android/` a partir do [app.json](app.json) (ela não é
versionada). Sem chave própria, o release local é assinado com a chave de depuração. Também
dá para gerar na nuvem com `npm run apk` (EAS).

## Estrutura

```
App.js                              barra superior, navegação (pilha de telas) e "Sair"
src/sincronizacao/nucleo.js         modo offline: dados no aparelho, fila e sincronização (cópia do fatura-web)
src/estado/dados.js                 o que as telas leem e as ações (= composables/useDados.js da versão Vue)
src/estado/sessao.js                token JWT e nome do usuário (renovado pela sincronização)
src/estado/aviso.js                 mensagens no rodapé
src/estado/loja.js                  estado global lido com useSyncExternalStore (faz o papel dos ref() do Vue)
src/servicos/api.js                 chamadas à fatura-api
src/servicos/ofx.js                 escolher e ler os .ofx do aparelho (expo-document-picker + expo-file-system)
src/servicos/windows1252.js         decodificação do windows-1252 dos OFX do BB
src/servicos/armazenamento.js       gravação no aparelho (expo-sqlite/kv-store)
src/servicos/atualizacao.js         consulta a última release no GitHub (aviso de versão nova)
src/telas/                          login, início, faturas, fatura, importar, lojas
src/componentes/                    barra, resumo por categoria, diálogos de compra e de loja, sugestão, comuns
src/estilos.js                      cores e estilos (equivale ao estilo.css)
src/formatar.js                     dinheiro, datas e meses (sem Intl)
test/                               testes no Node (node --test)
```

## Diferenças em relação à versão Vue

| | Vue (PWA) | React Native |
|---|---|---|
| Dados locais | `localStorage` | `expo-sqlite/kv-store` (mesmo formato) |
| Navegação | `#` do endereço | pilha de telas; botão "voltar" do Android |
| Diálogos | `<dialog>` | `Modal` que sobe do rodapé |
| `<select>` | nativo | lista num diálogo |
| Mês da fatura na importação | `<input type="month">` | botões ‹ › |
| Data da compra à mão | `<input type="date">` | texto DD/MM/AAAA |
| Confirmação | `confirm()` / `prompt()` | `Alert` nativo / diálogo com campo |
| Ler o OFX | `File` + `TextDecoder("windows-1252")` | `expo-file-system` + decodificador próprio |
| Atualizar | ao voltar para a aba | ao voltar para o app e puxando a tela |
