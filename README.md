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
5. **Dia e noite:** o sítio tem um dia de 6 minutos (dia, entardecer, noite, amanhecer).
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

## Ajustes rápidos (`game.js`)

- `DECAY`: velocidade com que comida, água, carinho e ninho caem.
- `LAY_SECS`: segundos de bom cuidado para cada ovo.
- `INCUBATE_SECS`: tempo para chocar.
- `FRIENDS`: bichos, condições de aparição e bônus.
