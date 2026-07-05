// ---------------------------------------------------------------------------
// main.ts — ponto de entrada do Sophia Adventure.
// Configura o Phaser 4 (pixel art, Arcade Physics, escala responsiva) e
// registra todas as cenas: boot, menu, 10 fases, 3 minigames e telas de fim.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { LARGURA_JOGO, ALTURA_JOGO, GRAVIDADE_Y } from './utils/config';

import BootScene from './scenes/BootScene';
import MenuScene from './scenes/MenuScene';
import Phase01Scene from './scenes/Phase01Scene';
import Phase02Scene from './scenes/Phase02Scene';
import Phase03Scene from './scenes/Phase03Scene';
import Phase04Scene from './scenes/Phase04Scene';
import Phase05Scene from './scenes/Phase05Scene';
import Phase06Scene from './scenes/Phase06Scene';
import Phase07Scene from './scenes/Phase07Scene';
import Phase08Scene from './scenes/Phase08Scene';
import Phase09Scene from './scenes/Phase09Scene';
import Phase10Scene from './scenes/Phase10Scene';
import MinigameBloodDrawScene from './scenes/MinigameBloodDrawScene';
import MinigameSutureScene from './scenes/MinigameSutureScene';
import MinigameNebulizationScene from './scenes/MinigameNebulizationScene';
import PhaseCompleteScene from './scenes/PhaseCompleteScene';
import GameOverScene from './scenes/GameOverScene';
import VictoryScene from './scenes/VictoryScene';

const jogo = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: LARGURA_JOGO,
  height: ALTURA_JOGO,
  pixelArt: true, // nearest-neighbor: bordas nítidas, sem blur
  backgroundColor: '#10141f',
  scale: {
    mode: Phaser.Scale.FIT,        // escala responsiva mantendo proporção
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: GRAVIDADE_Y },
      debug: false
    }
  },
  scene: [
    BootScene,
    MenuScene,
    Phase01Scene, Phase02Scene, Phase03Scene, Phase04Scene, Phase05Scene,
    Phase06Scene, Phase07Scene, Phase08Scene, Phase09Scene, Phase10Scene,
    MinigameBloodDrawScene, MinigameSutureScene, MinigameNebulizationScene,
    PhaseCompleteScene, GameOverScene, VictoryScene
  ]
});

// Exposta no console do navegador para depuração (ex.: pular para uma cena).
(window as unknown as { jogo: Phaser.Game }).jogo = jogo;
