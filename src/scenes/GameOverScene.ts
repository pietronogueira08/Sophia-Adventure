// ---------------------------------------------------------------------------
// GameOverScene.ts — mostrada quando a imunidade de Sophia zera.
// Reinicia a fase ATUAL (do checkpoint, se alcançado) — nunca o jogo todo.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { chaveFase } from './BasePhaseScene';
import { Sfx } from '../utils/audio';

interface DadosGameOver {
  fase: number;
  doCheckpoint: boolean;
}

export default class GameOverScene extends Phaser.Scene {
  private dados!: DadosGameOver;

  constructor() {
    super('GameOver');
  }

  init(data: DadosGameOver): void {
    this.dados = data;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#2a1020');

    this.add.text(160, 50, 'IMUNIDADE ESGOTADA!', {
      fontFamily: 'monospace', fontSize: '14px', color: '#e05a5a', fontStyle: 'bold'
    }).setOrigin(0.5);

    const sophia = this.add.sprite(160, 84, 'sophia', 11);
    sophia.anims.play('sophia-derrota');

    this.add.text(160, 110, `Sophia precisa se recuperar...`, {
      fontFamily: 'monospace', fontSize: '8px', color: '#c8c8d4'
    }).setOrigin(0.5);
    this.add.text(160, 130, this.dados.doCheckpoint
      ? 'ESPACO: tentar de novo (do checkpoint)'
      : 'ESPACO: tentar de novo', {
      fontFamily: 'monospace', fontSize: '8px', color: '#6ad46a'
    }).setOrigin(0.5);
    this.add.text(160, 144, 'ESC: voltar ao menu', {
      fontFamily: 'monospace', fontSize: '8px', color: '#9fd4e8'
    }).setOrigin(0.5);

    this.input.keyboard!.once('keydown-SPACE', () => {
      Sfx.clique();
      this.scene.start(chaveFase(this.dados.fase), { doCheckpoint: this.dados.doCheckpoint });
    });
    this.input.keyboard!.once('keydown-ESC', () => this.scene.start('Menu'));
    this.input.once('pointerdown', () => {
      Sfx.clique();
      this.scene.start(chaveFase(this.dados.fase), { doCheckpoint: this.dados.doCheckpoint });
    });
  }
}
