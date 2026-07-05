# Sophia Adventure 🩺

Jogo de plataforma 2D em pixel art no qual **Sophia**, uma médica de jaleco
branco (com "FMC" no bolso) e estetoscópio, enfrenta vírus e bactérias ao longo
de **10 fases** — encerrando cada uma com uma sequência de **3 minigames
médicos**: Tirar Sangue → Sutura → Nebulização.

Feito com **Phaser 4** + TypeScript + Vite.

## Como rodar

```bash
npm install
npm run dev
```

Abra http://localhost:5173. Para gerar a versão de produção: `npm run build`
(saída em `dist/`, hospedável em qualquer serviço estático, ex.: Vercel).

## Controles

| Ação | Teclas |
|---|---|
| Mover | ← → ou A / D |
| Pular | ESPAÇO ou ↑ |
| Atirar vacina | X ou J |
| Voltar ao menu | ESC |
| Minigames | Setas + ESPAÇO + mouse (instruções na tela) |

## Estrutura das fases

| Fases | Ambiente | Elemento exclusivo |
|---|---|---|
| 1–3 | Hospital | Elevadores (plataformas verticais) e macas deslizantes |
| 4–6 | Clínica | Esteiras de exame (plataformas horizontais) |
| 7–8 | Floresta | Troncos rolantes e plataformas flutuantes sobre o rio |
| 9–10 | Casas | Telhados inclinados (degraus) e clímax de dificuldade |

Inimigos: **Vironte** (voador senoidal, fase 1+), **Bacilo** (terrestre, fase 2+),
**Vironte-X** (mais rápido e errático, fase 5+) e **Bacilo Duplo** (divide-se em
2 minis ao ser atingido, fase 6+).

Cada fase tem 1 checkpoint no meio; a imunidade zerada reinicia apenas a fase
atual. O progresso (fases desbloqueadas + vacinas) é salvo no `localStorage`.

## Estrutura do código

```
src/
  main.ts                  — configuração do Phaser 4 e registro das cenas
  scenes/
    BootScene.ts           — gera texturas placeholder e animações
    MenuScene.ts           — menu com seleção de fases desbloqueadas
    BasePhaseScene.ts      — toda a lógica de fase (compartilhada pelas 10)
    Phase01..10Scene.ts    — uma cena fina por fase (dados em utils/levels.ts)
    MinigameBloodDrawScene.ts / MinigameSutureScene.ts / MinigameNebulizationScene.ts
    PhaseCompleteScene.ts / GameOverScene.ts / VictoryScene.ts
  objects/
    Player.ts              — Sophia (movimento, pulo, ataque, imunidade)
    Virus.ts               — Vironte / Vironte-X
    Bacteria.ts            — Bacilo / Bacilo Duplo / minis
  sprites/                 — reservado para os assets finais (ver README interno)
  utils/
    config.ts              — constantes e persistência (localStorage)
    levels.ts              — level design data-driven das 10 fases
    textures.ts            — pixel art procedural (placeholders)
    audio.ts               — trilha chiptune e SFX via Web Audio API
```

Observações de design: o pulo duplo existe como upgrade opcional
(`PULO_DUPLO_ATIVADO` em `src/utils/config.ts`, desativado por padrão), e a
falha nos minigames nunca bloqueia o progresso — no máximo custa 1 segmento de
imunidade, conforme a especificação.
