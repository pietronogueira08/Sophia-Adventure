// ---------------------------------------------------------------------------
// BootScene.ts — inicialização: gera as texturas placeholder e as animações
// globais, depois segue para o menu.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { gerarTexturas, criarAnimacoes } from '../utils/textures';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    gerarTexturas(this);
    criarAnimacoes(this);
    this.scene.start('Menu');
  }
}
