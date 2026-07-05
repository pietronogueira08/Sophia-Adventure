// ---------------------------------------------------------------------------
// MinigameNebulizationScene.ts — Minigame 3/3: Nebulização.
// Arraste a máscara até encaixar sobre nariz/boca do paciente. Com a máscara
// encaixada, a barra de tratamento avança (~12s). O paciente se mexe
// periodicamente (com aviso visual "!"), exigindo reajuste rápido.
// Sucesso = barra completa sem interrupções longas.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { DadosMinigame } from '../utils/config';
import { Sfx } from '../utils/audio';

const DURACAO_TRATAMENTO = 12; // segundos com a máscara encaixada
const RAIO_ENCAIXE = 11;       // distância máxima para considerar encaixada
const DRENO_APOS = 3.5;        // segundos desencaixada até começar a drenar

export default class MinigameNebulizationScene extends Phaser.Scene {
  private dados!: DadosMinigame;

  private rostoX = 110;
  private rostoY = 100;
  private mascaraX = 250;
  private mascaraY = 130;
  private arrastando = false;
  private encaixada = false;

  private progresso = 0;         // 0..DURACAO_TRATAMENTO
  private tempoDesencaixada = 0;
  private avisoAtivo = false;
  private proximoMovimento = 0;
  private terminado = false;

  private gfx!: Phaser.GameObjects.Graphics;
  private txtStatus!: Phaser.GameObjects.Text;
  private txtAviso!: Phaser.GameObjects.Text;

  constructor() {
    super('MinigameNebulization');
  }

  init(data: DadosMinigame): void {
    this.dados = data;
    this.rostoX = 110;
    this.rostoY = 100;
    this.mascaraX = 250;
    this.mascaraY = 130;
    this.arrastando = false;
    this.encaixada = false;
    this.progresso = 0;
    this.tempoDesencaixada = 0;
    this.avisoAtivo = false;
    this.terminado = false;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#20283c');
    this.cameras.main.fadeIn(300, 0, 0, 0);

    this.add.text(160, 8, 'ATENDIMENTO — MINIGAME 3/3: NEBULIZACAO', {
      fontFamily: 'monospace', fontSize: '8px', color: '#6ad46a'
    }).setOrigin(0.5);
    this.txtStatus = this.add.text(160, 20, 'ARRASTE a mascara ate o nariz/boca do paciente', {
      fontFamily: 'monospace', fontSize: '7px', color: '#c8c8d4'
    }).setOrigin(0.5);
    this.txtAviso = this.add.text(0, 0, '!', {
      fontFamily: 'monospace', fontSize: '16px', color: '#e8d46a', fontStyle: 'bold'
    }).setOrigin(0.5).setVisible(false);

    this.gfx = this.add.graphics();
    this.proximoMovimento = this.time.now + 4500;

    // Arrastar a máscara com o ponteiro (mouse/toque)
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.worldX, p.worldY, this.mascaraX, this.mascaraY) < 20) {
        this.arrastando = true;
      }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.arrastando) {
        this.mascaraX = Phaser.Math.Clamp(p.worldX, 12, 308);
        this.mascaraY = Phaser.Math.Clamp(p.worldY, 34, 172);
      }
    });
    this.input.on('pointerup', () => {
      this.arrastando = false;
    });
  }

  update(tempo: number, delta: number): void {
    if (this.terminado) {
      this.desenhar();
      return;
    }
    const dt = delta / 1000;

    // Posição-alvo (nariz/boca): um pouco abaixo do centro do rosto
    const alvoX = this.rostoX;
    const alvoY = this.rostoY + 10;

    // Encaixe: perto o suficiente do alvo (com feedback e "imã" suave)
    const dist = Phaser.Math.Distance.Between(this.mascaraX, this.mascaraY, alvoX, alvoY);
    const estavaEncaixada = this.encaixada;
    this.encaixada = dist <= RAIO_ENCAIXE;
    if (this.encaixada && !this.arrastando) {
      // Imã: gruda no lugar certo quando solta perto
      this.mascaraX = alvoX;
      this.mascaraY = alvoY;
    }
    if (this.encaixada && !estavaEncaixada) Sfx.coleta();

    // Progresso do tratamento
    if (this.encaixada) {
      this.tempoDesencaixada = 0;
      this.progresso += dt;
      this.txtStatus.setText('Tratamento em andamento... mantenha a mascara no lugar');
      if (this.progresso >= DURACAO_TRATAMENTO) this.finalizar();
    } else {
      this.tempoDesencaixada += dt;
      // Interrupção longa: o progresso começa a drenar
      if (this.tempoDesencaixada > DRENO_APOS && this.progresso > 0) {
        this.progresso = Math.max(0, this.progresso - dt * 0.5);
        this.txtStatus.setText('Mascara fora do lugar! O tratamento esta regredindo!');
      } else if (this.progresso > 0) {
        this.txtStatus.setText('Reencaixe a mascara!');
      }
    }

    // Paciente se mexe periodicamente (com aviso visual antes)
    if (!this.avisoAtivo && tempo >= this.proximoMovimento && this.progresso < DURACAO_TRATAMENTO - 0.5) {
      this.avisoAtivo = true;
      this.txtAviso.setPosition(this.rostoX, this.rostoY - 42).setVisible(true);
      this.tweens.add({ targets: this.txtAviso, alpha: { from: 1, to: 0.2 }, yoyo: true, repeat: 3, duration: 110 });
      this.time.delayedCall(800, () => {
        this.txtAviso.setVisible(false).setAlpha(1);
        // O rosto muda de posição; a máscara fica para trás (desencaixa)
        const novoX = Phaser.Math.Between(75, 185);
        const novoY = Phaser.Math.Between(88, 118);
        this.tweens.add({
          targets: this,
          rostoX: novoX,
          rostoY: novoY,
          duration: 260,
          ease: 'Sine.easeInOut'
        });
        this.avisoAtivo = false;
        this.proximoMovimento = this.time.now + Phaser.Math.Between(3800, 6000);
      });
    }

    this.desenhar();
  }

  private finalizar(): void {
    if (this.terminado) return;
    this.terminado = true;
    Sfx.sucesso();
    this.txtStatus.setText('Tratamento completo! Paciente respirando bem.');
    this.dados.resultados.push({ nome: 'Nebulizacao', sucesso: true, detalhe: 'Tratamento completo!' });
    this.time.delayedCall(1400, () => this.scene.start('PhaseComplete', this.dados));
  }

  private desenhar(): void {
    const g = this.gfx;
    g.clear();

    // Travesseiro / maca
    g.fillStyle(0x3a4a6b); g.fillRect(30, 130, 260, 30);
    g.fillStyle(0xe8e8f0); g.fillRect(50, 66, 120, 70);

    // Rosto do paciente
    g.fillStyle(0xf0c8a0); g.fillCircle(this.rostoX, this.rostoY, 26);
    g.fillStyle(0x5a3a1b); g.fillRect(this.rostoX - 26, this.rostoY - 26, 52, 10); // cabelo
    // Olhos
    g.fillStyle(0x222222);
    g.fillRect(this.rostoX - 12, this.rostoY - 6, 4, 3);
    g.fillRect(this.rostoX + 8, this.rostoY - 6, 4, 3);

    // Zona-alvo (nariz/boca) — contorno indicador de encaixe
    const alvoX = this.rostoX;
    const alvoY = this.rostoY + 10;
    g.lineStyle(1, this.encaixada ? 0x6ad46a : 0xe8d46a, 0.9);
    g.strokeRect(alvoX - 11, alvoY - 8, 22, 16);

    // Máscara de nebulização
    g.fillStyle(0xbfe8f0, 0.92);
    g.fillRoundedRect(this.mascaraX - 12, this.mascaraY - 9, 24, 18, 5);
    g.lineStyle(1, this.encaixada ? 0x2b8a5c : 0x5a9ab5);
    g.strokeRoundedRect(this.mascaraX - 12, this.mascaraY - 9, 24, 18, 5);
    // Tubo do nebulizador
    g.lineStyle(2, 0x8a94a8);
    g.lineBetween(this.mascaraX, this.mascaraY + 9, 290, 168);
    g.fillStyle(0x8a94a8); g.fillRect(282, 160, 22, 14); // aparelho

    // Vapor saindo quando encaixada
    if (this.encaixada && !this.terminado) {
      const t = this.time.now / 300;
      g.fillStyle(0xffffff, 0.35);
      for (let i = 0; i < 3; i++) {
        const fy = this.mascaraY - 14 - ((t * 8 + i * 9) % 26);
        g.fillCircle(this.mascaraX - 6 + i * 6, fy, 2.5);
      }
    }

    // Barra de progresso do tratamento
    const p = Math.min(1, this.progresso / DURACAO_TRATAMENTO);
    g.fillStyle(0x10141f); g.fillRect(60, 32, 200, 8);
    g.fillStyle(0x6ad46a); g.fillRect(61, 33, 198 * p, 6);
    g.lineStyle(1, 0xffffff); g.strokeRect(60, 32, 200, 8);
  }
}
