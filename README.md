# Poleiro: cuide da sua galinha

Jogo web simples (HTML, CSS e JS puros, sem build e sem dependências).
O progresso fica salvo no navegador (`localStorage`).

## Como jogar

1. Escolha e batize sua galinha.
2. Mantenha **comida, água, carinho e poleiro limpo** altos. Se ela estiver bem, bota um ovo de tempos em tempos.
3. **Colete** os ovos no ninho e **choque** um deles para nascer um pintinho (cerca de 1 minuto). Sem um galo, só metade dos ovos é fértil.
4. Quando um bicho aparecer no sítio, toque nele para brincar. Cada amigo dá um bônus:
   - Caramelo (cachorro): o carinho dura mais.
   - Seu Galdino (galo): todo ovo choca e o choco é mais rápido.
   - Mingau (gato): a comida dura mais.
   - Mimosa (vaca): os ovos saem mais rápido.
   - Pampa (cavalo): a água dura mais.
   - Torresmo (porco): o poleiro suja mais devagar.
5. **Dia e noite:** o sítio tem dia, entardecer, noite e amanhecer. A duração do dia depende do **ritmo** escolhido (veja "Ritmo do dia" abaixo). Os tempos citados neste texto valem para o ritmo de teste de 6 minutos por dia; em um ritmo real, multiplique.
   - De dia o **gavião** ronda. Toque nele para espantar, ou recolha os pintinhos no poleiro. O Caramelo espanta metade deles sozinho.
   - Ao entardecer, **leve os pintinhos para o poleiro**. De noite o **lagarto** aparece e leva pelo menos 1 pintinho de quem ficou do lado de fora.
   - O poleiro é aberto sozinho ao amanhecer.
   - **Os bichos vão e vêm:** ficam um tempo no sítio, somem e voltam em hora aleatória. Quem tem pouca amizade demora mais para voltar. Brincar com um bicho (também depois de virarem amigos) faz ele ficar mais tempo e voltar mais cedo. Se você ignora um amigo, o vínculo esfria aos poucos.
   - **À noite** todos vão dormir e só o Seu Galdino, se já for amigo, fica no poleiro. De manhã eles voltam aos poucos.
6. **Abandono:** se comida ou água ficarem abaixo de 20% por 30 minutos seguidos, os pintinhos fogem do poleiro, a galinha vai atrás deles e você precisa adotar outra galinha. Um aviso mostra a contagem regressiva e, ao alimentar a galinha, a contagem zera. O tempo com o jogo fechado também conta. O sítio, os amigos e as conquistas ficam. Para dar mais folga com o jogo fechado, mude `AWAY_NEG` no começo do `game.js` (0 = não conta).
7. **Tempos:** do cheio ao vazio, o poleiro leva 10 min para sujar, o carinho 20 min (2x o poleiro), a água 40 min (2x o carinho) e a comida 2 h (3x a água).
8. **Doenças:** ao amanhecer, poleiro abaixo de 70% conta como noite suja.
   - Noite suja: os pintinhos podem adoecer.
   - 2 noites sujas seguidas, com o poleiro em 50% ou menos: um pintinho pode morrer. A cada noite suja a mais, o risco se repete.
   - A partir da 2ª noite suja a galinha (mais resistente) também pode adoecer. Com 4 noites sujas seguidas e poleiro em 50% ou menos, ela pode morrer.
   - Poleiro limpo ao amanhecer cura os pintinhos. As **folhas medicinais** (cartão Saúde) curam os pintinhos na hora.
   - Galinha doente precisa de folhas **uma vez por dia, por 2 dias**. Sem folhas por 2 dias ela fica **fraca** (para de botar) e no 3º dia sem folhas morre.
   - Enquanto a galinha está doente, os pintinhos podem fugir ou ser atacados. Se ela morre, os pintinhos órfãos vão embora e você adota outra galinha.
   - Com o jogo fechado as noites não contam para doenças (mude `AWAY_NIGHTS` no `game.js` para contar uma parte).
9. Você pode fechar o jogo: pode haver ovo novo quando voltar, mas os status continuam caindo e fome e sede contam para o abandono (item 6).

## Ritmo do dia

Escolha na tela de adoção ou no menu (e troque quando quiser; vale para o jogo atual e fica salvo no aparelho, mesmo depois de recomeçar do zero):

| Ritmo | Dura 1 dia | Para quem |
|---|---|---|
| **Dia real** (padrão) | 24 h | pouco tempo: 1 ou 2 visitas por dia bastam |
| Desmotivado | 12 h | poucas visitas por dia |
| Motivado | 4 h | passa no jogo várias vezes ao dia |
| Acelerado | 1 h | o sítio corre, sempre há algo a fazer |

Tudo acompanha o dia na mesma proporção: sede, fome, carinho, sujeira, ovos, choco, visitas dos amigos, estações, idade da galinha, plantas e o prazo de abandono. Por exemplo, no Dia real o poleiro leva 40 h para sujar e a comida dura 20 dias; no Acelerado, 1 h 40 min e 20 h. O que continua em tempo real são só as animações e os tempos de resposta dos botões. O tempo com o jogo fechado conta igual (a noite que passar enquanto você está fora não traz o lagarto). Os tempos do passo 6 em diante são dados no ritmo de teste de 6 minutos por dia; multiplique pelo ritmo escolhido. Para testar rápido, abra o jogo com `?day=360` (segundos reais por dia).

## Novidades da versão 7

Obs.: nesta seção, "dia do sítio" = o ritmo escolhido; "6 minutos" é o dia do ritmo de teste.


10. **Recomeçar do zero:** o botão de menu (três tracinhos, no topo) abre o menu com "Recomeçar do zero". Há uma confirmação e, se confirmar, tudo é apagado e você volta para a tela de adoção. Esse botão também aparece na tela de despedida.
11. **Moedinhas e loja:** a moedinha no topo abre a **Loja do sítio**, com 20 melhorias (as 9 primeiras são baratas, da 10ª em diante custam bem mais). As moedinhas vêm de:
    - **Metas do dia** (3 por dia do sítio, +6 de bônus se cumprir todas). Mudam conforme a **fase da galinha**, a **estação** e o **clima**.
    - **Conquistas** (amizades, pintinhos vivos, noites seguras, estações vividas, árvore, melhorias compradas etc.).
    - **Mesada do galinheiro**, todo dia: 1 moedinha por pintinho vivo e por amigo.
    - Achar moedinha no mato ao capinar, e colher frutas da árvore.
12. **Idade da galinha:** Jovem, Adulta (12 dias), Experiente (40) e Idosa (90). Um dia do sítio dura o que o ritmo definir. Com o tempo ela bota mais devagar e pede mais carinho, mas as moedinhas rendem mais e ela se defende melhor do gavião.
13. **Estações:** primavera, verão, outono e inverno (8 dias do sítio cada). O jogo começa na estação real (hemisfério sul).
    - Primavera: plantas e mato crescem rápido.
    - Verão: mais sede; sem sombra, ainda mais.
    - Outono: folhas caindo, o poleiro suja mais rápido, a árvore dá frutas.
    - Inverno: friozinho (mais carinho e comida, menos ovos), plantas quase paradas. A "Palha quentinha" resolve.
14. **Clima:** cada dia tem sol, nublado ou chuva. Chuva suja o poleiro, faz o mato crescer, afasta o gavião e resfria os pintinhos que estiverem sem abrigo. Recolha-os ou dê abrigo (árvore ou toldo).
15. **Plantas:** a partir do 3º dia nasce uma plantinha. Regue (e capine o mato ao redor) para ela virar broto, muda, árvore jovem e árvore frondosa.
    - Muda: dá sombra e abriga da chuva.
    - Árvore jovem: atrapalha o gavião, dá frutas e é lugar para descansar à noite.
    - Árvore frondosa: protege ainda mais.
    - Mato alto suja o poleiro e atrapalha os ovos.
16. **Proteção dos pintinhos (loja):** cerquinha de gravetos, cerca de tela, portãozinho com tranca, rede anti-gavião, espantalho, sininho, lanterna de vaga-lume e puxadinho.

## Publicar

Os arquivos são estáticos. O `index.html` precisa ficar na raiz.

**Vercel (CLI)**

```bash
npm i -g vercel
cd pasta-onde-extraiu-o-zip
vercel --prod
```

Na primeira vez, responda "No" para "Want to modify these settings?" e deixe Framework Preset como "Other". Não precisa de build command nem de output directory.

**Sem terminal (arrastar e soltar)**

- Netlify Drop: https://app.netlify.com/drop (arraste a pasta ou o zip)
- Cloudflare Pages (upload direto) ou GitHub Pages também funcionam.

**Testar local**

```bash
python3 -m http.server 8080
```

Abra `http://localhost:8080`. Na mesma rede Wi-Fi, abra `http://IP-DO-COMPUTADOR:8080` no celular.

## No celular

Depois de publicado (HTTPS), abra o link no navegador e use "Adicionar à tela inicial". O jogo abre como app e funciona offline depois da primeira visita.

## Ajustes rápidos

- `economy.js`: `PRICE_SCALE` (preços da loja), `UPGRADES` (melhorias), `GOALS` (metas do dia).
- `game.js`: `PACES` (ritmos do dia e quanto dura cada um).
- `world.js`: `SEASON_DAYS`, `AWAY_TIME`, estágios da galinha e da árvore, chance de clima por estação.

`game.js`:

- `DECAY`: velocidade com que comida, água, carinho e ninho caem.
- `LAY_SECS`: segundos de bom cuidado para cada ovo.
- `INCUBATE_SECS`: tempo para chocar.
- `FRIENDS`: bichos, condições de aparição e bônus.
