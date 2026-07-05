// ---------------------------------------------------------------------------
// PhaseCompleteScene.ts — tela "Fase Completa", exibida APÓS a sequência dos
// 3 minigames. Mostra o resumo do atendimento, salva o progresso
// (fase desbloqueada + vacinas) e oferece próxima fase / menu.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { DadosMinigame, carregarProgresso, salvarProgresso, TOTAL_FASES } from '../utils/config';
import { chaveFase } from './BasePhaseScene';
import { Sfx } from '../utils/audio';

export default class PhaseCompleteScene extends Phaser.Scene {
  private dados!: DadosMinigame;

  constructor() {
    super('PhaseComplete');
  }

  init(data: DadosMinigame): void {
    this.dados = data;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1a2340');
    this.cameras.main.fadeIn(300, 0, 0, 0);

    // --- Salva o progresso (desbloqueia a próxima fase e soma as vacinas) ---
    const progresso = carregarProgresso();
    const proxima = Math.min(TOTAL_FASES, this.dados.fase + 1);
    progresso.faseDesbloqueada = Math.max(progresso.faseDesbloqueada, proxima);
    progresso.vacinas += this.dados.vacinasColetadas;
    salvarProgresso(progresso);

    // --- Título ---
    this.add.text(160, 22, `FASE ${this.dados.fase} COMPLETA!`, {
      fontFamily: 'monospace', fontSize: '14px', color: '#6ad46a', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.add.text(160, 36, 'Paciente atendido com sucesso', {
      fontFamily: 'monospace', fontSize: '7px', color: '#9fd4e8'
    }).setOrigin(0.5);

    const sophia = this.add.sprite(160, 56, 'sophia', 10);
    sophia.anims.play('sophia-vitoria');

    // --- Resumo dos 3 minigames ---
    this.dados.resultados.forEach((r, i) => {
      const y = 80 + i * 14;
      const icone = r.sucesso ? 'OK' : 'X ';
      const cor = r.sucesso ? '#6ad46a' : '#e05a5a';
      this.add.text(70, y, icone, { fontFamily: 'monospace', fontSize: '8px', color: cor });
      this.add.text(90, y, `${r.nome}: ${r.detalhe}`, {
        fontFamily: 'monospace', fontSize: '7px', color: '#e8e8f0'
      });
    });

    this.add.text(160, 128, `Vacinas coletadas na fase: ${this.dados.vacinasColetadas}`, {
      fontFamily: 'monospace', fontSize: '7px', color: '#9fd4e8'
    }).setOrigin(0.5);

    // --- Botões ---
    if (this.dados.fase < TOTAL_FASES) {
      this.criarBotao(110, 150, 'PROXIMA FASE', () => this.scene.start(chaveFase(this.dados.fase + 1)));
    } else {
      this.criarBotao(110, 150, 'GRANDE FINAL', () => this.scene.start('Victory'));
    }
    this.criarBotao(210, 150, 'MENU', () => this.scene.start('Menu'));
  }

  private criarBotao(x: number, y: number, rotulo: string, acao: () => void): void {
    const caixa = this.add.rectangle(x, y, 92, 18, 0x2b8a5c).setStrokeStyle(1, 0x6ad46a)
      .setInteractive({ useHandCursor: true });
    this.add.text(x, y, rotulo, {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff'
    }).setOrigin(0.5);
    caixa.on('pointerover', () => caixa.setFillStyle(0x3bb87c));
    caixa.on('pointerout', () => caixa.setFillStyle(0x2b8a5c));
    caixa.on('pointerdown', () => {
      Sfx.clique();
      acao();
    });
  }
}
