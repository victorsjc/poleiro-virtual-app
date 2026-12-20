# Poleiro: cuide da sua galinha

Jogo web simples (HTML, CSS e JS puros, sem build e sem dependências).
O progresso fica salvo no navegador (`localStorage`).

## Como jogar

1. Escolha e batize sua galinha.
2. Mantenha **comida, água, carinho e ninho limpo** altos. Se ela estiver bem, bota um ovo de tempos em tempos.
3. **Colete** os ovos no ninho e **choque** um deles para nascer um pintinho (cerca de 1 minuto).
4. Quando um bicho aparecer no sítio (Caramelo, Mingau, Mimosa), toque nele para brincar. Cada amigo dá um bônus.
5. Você pode fechar o jogo: ela nunca passa mal de verdade enquanto você está fora, e pode ter ovo novo quando voltar.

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
