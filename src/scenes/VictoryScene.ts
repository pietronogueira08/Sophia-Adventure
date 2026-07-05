// ---------------------------------------------------------------------------
// VictoryScene.ts — tela de vitória final, após completar a Fase 10.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { carregarProgresso } from '../utils/config';
import { Sfx, tocarMusica, pararMusica } from '../utils/audio';

export default class VictoryScene extends Phaser.Scene {
  constructor() {
    super('Victory');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1a2340');
    this.cameras.main.fadeIn(500, 0, 0, 0);
    tocarMusica('menu');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => pararMusica());

    this.add.text(160, 34, 'PARABENS, DRA. SOPHIA!', {
      fontFamily: 'monospace', fontSize: '14px', color: '#6ad46a', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.add.text(160, 52, 'Todos os pacientes foram salvos e a epidemia', {
      fontFamily: 'monospace', fontSize: '7px', color: '#e8e8f0'
    }).setOrigin(0.5);
    this.add.text(160, 62, 'de virus e bacterias foi controlada!', {
      fontFamily: 'monospace', fontSize: '7px', color: '#e8e8f0'
    }).setOrigin(0.5);

    const sophia = this.add.sprite(160, 92, 'sophia', 10).setScale(2);
    sophia.anims.play('sophia-vitoria');

    // Chuva de partículas verdes comemorativas
    this.add.particles(0, 0, 'particula-verde', {
      x: { min: 0, max: 320 },
      y: -6,
      lifespan: 2600,
      speedY: { min: 25, max: 60 },
      scale: { start: 1, end: 0 },
      quantity: 1,
      frequency: 140
    });

    const progresso = carregarProgresso();
    this.add.text(160, 128, `Total de vacinas coletadas: ${progresso.vacinas}`, {
      fontFamily: 'monospace', fontSize: '8px', color: '#9fd4e8'
    }).setOrigin(0.5);

    const botao = this.add.rectangle(160, 152, 110, 18, 0x2b8a5c).setStrokeStyle(1, 0x6ad46a)
      .setInteractive({ useHandCursor: true });
    this.add.text(160, 152, 'VOLTAR AO MENU', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff'
    }).setOrigin(0.5);
    botao.on('pointerover', () => botao.setFillStyle(0x3bb87c));
    botao.on('pointerout', () => botao.setFillStyle(0x2b8a5c));
    botao.on('pointerdown', () => {
      Sfx.clique();
      this.scene.start('Menu');
    });
  }
}
