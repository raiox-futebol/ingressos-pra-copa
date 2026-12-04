# Monte sua Copa – Copa do Mundo Feminina 2027

Site estático do **Raio-X Futebol de Mulheres** (@raiox_futebol). Calcula o preço dos ingressos (inteira) jogo a jogo, por categoria, e simula os Passaportes Arena e Seleção montados com ingressos avulsos.

## Estrutura

```
index.html          página
styles.css          estilos
app.js              lógica da calculadora
data/precos.json    PREÇOS (o arquivo que você vai editar com mais frequência)
data/jogos.json     calendário, estádios e confrontos
assets/mapas/*.png  mapas de categorias de cada estádio
```

## Como atualizar os preços

Edite `data/precos.json`. Cada estádio (pela UF) tem as fases com `[Cat. 1, Cat. 2, Cat. 3]`, inteira, em reais:

```json
"SP": { "semifinal": [180, 130, null] }
```

- `null` = categoria ainda sem preço (o botão fica desativado).
- Fase ausente (por exemplo, `final`) = o jogo aparece como "Preço não divulgado".
- `estimados` = categorias com valor ainda estimado, sem comprovante (ícone amarelo na tabela por fase). Exemplo: `"estimados": { "RJ": { "quartas": [1, 2] } }`. Quando o comprovante chegar, corrija o preço e tire a categoria daqui.
- A tabela "Preço por jogo, por fase" é montada a partir deste arquivo; não precisa editá-la à mão.
- `notas` = texto curto acima dos valores de uma fase na tabela por fase. Exemplo: `"notas": { "RJ": { "brasil": "(abertura)" } }`.
- O aviso vermelho do topo (comprovantes que faltam) é texto fixo no `index.html`: atualize-o junto com os preços.
- Fases: `grupos`, `brasil` (jogos do Brasil na fase de grupos), `oitavas`, `quartas`, `semifinal`, `final`, `terceiro`.

## Depois do sorteio (11/12)

Os confrontos estão em `data/jogos.json`, no campo `confronto` de cada jogo, e o texto exibido é montado em `app.js` (função `confronto`). Depois do sorteio, é só trocar essa função para mostrar os nomes das seleções, ou acrescentar um campo `selecoes` em cada jogo.

## Publicar no Vercel

1. Suba esta pasta para um repositório no GitHub.
2. Em vercel.com: **Add New → Project**, escolha o repositório, deixe **Framework Preset = Other** e clique em **Deploy**.
3. Cada commit na branch principal publica uma nova versão.

> Para testar no computador, use um servidor local (por exemplo, `python3 -m http.server` dentro da pasta e abra http://localhost:8000). Abrindo o `index.html` direto do arquivo, o navegador bloqueia a leitura dos JSON.
