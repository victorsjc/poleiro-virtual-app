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
5. **Dia e noite:** o sítio tem dia, entardecer, noite e amanhecer. A duração do dia depende do **ritmo** escolhido (veja "Ritmo do dia" abaixo).
   - De dia o **gavião** ronda. Toque nele para espantar, ou recolha os pintinhos no poleiro. O Caramelo espanta metade deles sozinho.
   - Ao entardecer, **leve os pintinhos para o poleiro**. De noite o **lagarto** aparece e leva pelo menos 1 pintinho de quem ficou do lado de fora.
   - O poleiro é aberto sozinho ao amanhecer.
   - **Os bichos vão e vêm:** ficam um tempo no sítio, somem e voltam em hora aleatória. Quem tem pouca amizade demora mais para voltar. Brincar com um bicho (também depois de virarem amigos) faz ele ficar mais tempo e voltar mais cedo. Se você ignora um amigo, o vínculo esfria aos poucos.
   - **À noite** todos vão dormir e só o Seu Galdino, se já for amigo, fica no poleiro. De manhã eles voltam aos poucos.
6. **Abandono:** se comida ou água ficarem abaixo de 20% por tempo demais (3/4 do tempo que a água dura: 18 h no Dia real), os pintinhos fogem do poleiro, a galinha vai atrás deles e você precisa adotar outra galinha. Um aviso mostra a contagem regressiva e, ao alimentar a galinha, a contagem zera. O tempo com o jogo fechado também conta. O sítio, os amigos e as conquistas ficam.
7. **Tempos:** (valem para a galinha sozinha; cada pintinho consome mais 25% de comida e água, então com 4 pintinhos a comida e a água acabam 2x mais rápido) do cheio ao vazio, em fração do dia do sítio: o poleiro leva 1/4 de dia para sujar, o carinho 1/2 dia, a água 1 dia e a comida 3 dias. No Dia real são 6 h, 12 h, 24 h e 72 h; no Desmotivado 3 h, 6 h, 12 h e 36 h; no Motivado 1 h, 2 h, 4 h e 12 h; no Acelerado 15 min, 30 min, 1 h e 3 h. Amigos e melhorias alongam esses tempos.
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
| **Dia real** (padrão) | 24 h | pouco tempo: 1 visita por dia basta |
| Desmotivado | 12 h | poucas visitas por dia |
| Motivado | 4 h | passa no jogo várias vezes ao dia |
| Acelerado | 1 h | o sítio corre, sempre há algo a fazer |

Tudo acompanha o dia na mesma proporção: sede, fome, carinho, sujeira, ovos, choco, visitas dos amigos, estações, idade da galinha, plantas e o prazo de abandono. Por exemplo, no Dia real a água dura no máximo 1 dia e a comida 3 dias. O que continua em tempo real são só as animações e os tempos de resposta dos botões. O tempo com o jogo fechado conta igual (a noite que passar enquanto você está fora não traz o lagarto). Para testar rápido, abra o jogo com `?day=360` (segundos reais por dia).

## Acelerar o tempo (com moedinhas)

O cartão **Acelerar o tempo** gasta moedinhas para o sítio andar mais rápido, a qualquer momento:

| Botão | Custo | Efeito |
|---|---|---|
| **Tempo 2x** | 10 moedinhas | 1 minuto em que tudo anda 2x mais rápido: dia e noite, fome, sede, ovos, visitas, plantas e prazos |
| **Chocar 10x** | 3 moedinhas | 30 segundos em que só o choco do ovo anda 10x mais rápido |
| **Ovos 10x** | 3 moedinhas | 30 segundos em que a galinha bota 10x mais rápido, para coletar logo |

- O tempo acelerado só gasta com o jogo aberto, e um aviso no cenário mostra quanto falta.
- O choco só é acelerado quando há ovo chocando, e a postura quando a galinha está bem cuidada e o ninho tem vaga.
- Nos ritmos lentos o ganho é pequeno: 1 minuto a 2x rende 1 minuto extra de jogo e 30 segundos a 10x rendem 4 min 30 s extras de choco ou postura. Para mudar a força ou o custo, edite `BOOST_MULT` e `BOOSTS` no `economy.js`.

## Novidades da versão 7

Obs.: nesta seção, "dia do sítio" = a duração do ritmo escolhido.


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
14. **Clima:** cada dia é de sol ou nublado, e a **chuva vem em episódios curtos**, em hora sorteada (nunca o dia inteiro). Duração, em proporção ao dia do sítio: verão e inverno, alguns minutos (no Dia real, de 16 a 36 min); primavera, até cerca de 1 h; outono, algumas horas (de 2 a 4 h no Dia real). Quando começa a chover:
    - a galinha, os pintinhos e os amigos correm para dentro do poleiro e só saem quando passa;
    - gavião e lagarto não aparecem (o relógio deles pausa);
    - ninguém brinca com os amigos até a chuva parar;
    - a árvore é regada, o mato cresce e o poleiro suja mais rápido (a calha de chuva anula isso e ainda enche a água).
15. **Plantas:** a partir do 3º dia nasce uma plantinha. Regue (e capine o mato ao redor) para ela virar broto, muda, árvore jovem e árvore frondosa.
    - Muda: dá sombra no verão.
    - Árvore jovem: atrapalha o gavião, dá frutas e é lugar para descansar à noite.
    - Árvore frondosa: protege ainda mais.
    - Mato alto suja o poleiro e atrapalha os ovos.
16. **Proteção dos pintinhos (loja):** cerquinha de gravetos, cerca de tela, portãozinho com tranca, rede anti-gavião, espantalho, sininho, lanterna de vaga-lume e puxadinho.

## Lago, patos e marrecos (versão 14)

1. **Descoberta:** quando o sítio completa o 3º dia, a galinha sai para explorar e descobre um **grande lago**. Uma família de patos e marrecos mora lá: Dona Pata, Seu Marreco e dois filhotes (Nhoque e Pudim). A descoberta vale para o sítio todo e continua quando chega uma nova galinha.
2. **Painel de raças:** depois da descoberta aparece uma barra de ícones fixa embaixo da tela. Toque na **galinha** para ir ao sítio e no **pato** para ir ao lago. Um ponto vermelho no ícone avisa que aquela raça precisa de você; um ponto amarelo avisa que há ovos para coletar.
3. **Habitat do lago:** cenário próprio (lago, doca, ilha do ninho, vitórias-régias, algas), com dia e noite, estações e clima iguais aos do sítio.
4. **Cuidados:** Dar milho, Limpar o lago, Carinho e Nadar juntos. A comida dura 3 dias, o lago limpo 1,5 dia e o carinho 1 dia (no ritmo Dia real). Cada filhote come mais 20%.
5. **Ovos e filhotes:** a pata bota quando a família está bem, você coleta e choca no ninho de junco. Cada ovo vira um patinho (amarelo) ou um marrequinho (marrom listrado), com 90% de chance de vingar.
6. **Descuido:** com comida ou lago abaixo de 20% por meio dia, um filhote vai nadar para outro lago. Os pais nunca vão embora.
7. **Chuva é festa:** no lago a chuva renova a água e deixa todos felizes. No verão o limo cresce mais rápido; no inverno a comida acaba mais rápido. À noite todos dormem na ilha.
8. **Enquanto você está no lago**, o sítio fica sem inimigos (gavião e lagarto só aparecem quando você está lá), mas a fome e a sede das galinhas continuam.
9. **Moedinhas:** metas do dia do lago, 8 conquistas novas, mesada com os filhotes de pato e aceleração do tempo. **Chocar 10x** e **Ovos 10x** valem para o lugar em que você está; **Tempo 2x** vale para os dois.

Para o jogo ganhar uma terceira raça, basta incluí-la em `BREEDS` no `lago.js` (o painel de ícones se monta sozinho).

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

- `lago.js`: `LAKE_DAY` (dia em que o lago aparece), `LK_DECAY` (velocidade da fome, da sujeira e do carinho dos patos), `LK_LAY_SECS`, `LK_INC_SECS`, `LK_HATCH_ODDS`, `LK_NEG_STEP`, `LK_MAX_KIDS`, `BREEDS`.
- `economy.js`: `PRICE_SCALE` (preços da loja), `UPGRADES` (melhorias), `GOALS` (metas do dia).
- `game.js`: `PACES` (ritmos do dia e quanto dura cada um).
- `world.js`: `RAIN_DUR` (duração das chuvas), `CHICK_APPETITE` (quanto cada pintinho consome), `SEASON_DAYS`, `AWAY_TIME`, estágios da galinha e da árvore, chance de clima por estação.

`game.js`:

- `DECAY`: velocidade com que comida, água, carinho e ninho caem.
- `LAY_SECS`: segundos de bom cuidado para cada ovo.
- `INCUBATE_SECS`: tempo para chocar.
- `FRIENDS`: bichos, condições de aparição e bônus.

## Vida selvagem do lago (versão 15)

Tudo em `lagovida.js`.

- **Inimigos do lago** (só atacam enquanto você está no lago, e nunca na chuva): de dia o **jacaré** (aparece, avisa com "!", toque nele para espantar) e de noite a **raposa** (duas visitas por noite). Aparecem **o dobro** das vezes dos inimigos do sítio (`LK_ENEMY_X = 2`). Proteção: botão **Levar para o juncal** (solta sozinho ao amanhecer). Os pais nunca são levados.
- **Doenças** (checadas todo amanhecer): *Barriga de alga* (lago sujo) → **Hortelã-do-brejo**; *Piolho de pena* (pouco carinho) → **Banho de barro**; *Mofo no peito* (chuva num lago sujo) → **Vapor de eucalipto**. Remédio errado tira carinho (espera 5 s). Sem tratamento os patos ficam fracos e filhotes podem morrer. Doentes não botam ovos.
- **Amigos do brejo**: **Seu Sapão** (aparece com lago ≥ 60% limpo; o lago suja 25% mais devagar e ele avisa do jacaré com mais antecedência) e **Dona Capi** (aparece com 2 filhotes; carinho cai 30% mais devagar e o jacaré desiste mais vezes). Seguem as mesmas regras de amizade dos amigos do sítio.
- Novas metas do dia e 7 conquistas.
- Ajustes rápidos no topo do `lagovida.js`: `LK_ENEMY_X`, `LK_GATOR_WAIT`, `LK_FOX_PER_NIGHT`, `LK_GATOR_FAIL`, `LK_FOX_FAIL`.
