// ---------------------------------------------------------------------------
// MenuScene.ts — menu inicial com seleção de fases desbloqueadas,
// instruções de controle e opção de apagar o progresso.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { carregarProgresso, apagarProgresso, TOTAL_FASES } from '../utils/config';
import { chaveFase } from './BasePhaseScene';
import { Sfx, tocarMusica, pararMusica } from '../utils/audio';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const progresso = carregarProgresso();
    this.cameras.main.setBackgroundColor('#1a2340');

    // --- Título ---
    this.add.text(160, 22, 'SOPHIA ADVENTURE', {
      fontFamily: 'monospace', fontSize: '16px', color: '#6ad46a', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.add.text(160, 36, 'Uma médica contra vírus e bactérias', {
      fontFamily: 'monospace', fontSize: '7px', color: '#9fd4e8'
    }).setOrigin(0.5);

    // --- Sophia decorativa ---
    const sophia = this.add.sprite(160, 60, 'sophia', 0).setScale(1);
    sophia.anims.play('sophia-idle');

    // --- Grade de seleção de fases (2 linhas x 5 colunas) ---
    this.add.text(160, 82, 'SELECIONE A FASE', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff'
    }).setOrigin(0.5);

    for (let i = 1; i <= TOTAL_FASES; i++) {
      const col = (i - 1) % 5;
      const linha = Math.floor((i - 1) / 5);
      const x = 96 + col * 32;
      const y = 100 + linha * 26;
      const desbloqueada = i <= progresso.faseDesbloqueada;

      const caixa = this.add.rectangle(x, y, 26, 20, desbloqueada ? 0x2b8a5c : 0x3a3f4f)
        .setStrokeStyle(1, desbloqueada ? 0x6ad46a : 0x5a6478);
      this.add.text(x, y, desbloqueada ? String(i) : 'X', {
        fontFamily: 'monospace', fontSize: '10px', color: desbloqueada ? '#ffffff' : '#8a94a8'
      }).setOrigin(0.5);

      if (desbloqueada) {
        caixa.setInteractive({ useHandCursor: true });
        caixa.on('pointerover', () => caixa.setFillStyle(0x3bb87c));
        caixa.on('pointerout', () => caixa.setFillStyle(0x2b8a5c));
        caixa.on('pointerdown', () => {
          Sfx.clique();
          pararMusica();
          this.scene.start(chaveFase(i));
        });
      }
    }

    // --- Instruções de controle ---
    this.add.text(160, 154, 'SETAS/A-D mover · ESPACO pular · X/J atirar vacina', {
      fontFamily: 'monospace', fontSize: '7px', color: '#c8c8d4'
    }).setOrigin(0.5);
    this.add.text(160, 164, `Vacinas coletadas: ${progresso.vacinas}`, {
      fontFamily: 'monospace', fontSize: '7px', color: '#9fd4e8'
    }).setOrigin(0.5);

    // --- Apagar progresso ---
    const apagar = this.add.text(316, 174, 'apagar progresso', {
      fontFamily: 'monospace', fontSize: '6px', color: '#e05a5a'
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
    apagar.on('pointerdown', () => {
      apagarProgresso();
      Sfx.falha();
      this.scene.restart();
    });

    // Música do menu inicia no primeiro gesto do usuário (limitação dos navegadores)
    this.input.once('pointerdown', () => tocarMusica('menu'));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => pararMusica());
  }
}
