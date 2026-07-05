// ---------------------------------------------------------------------------
// MinigameSutureScene.ts — Minigame 2/3: Sutura.
// Ferimento com 5 pares de pontos de entrada/saída alternados e numerados.
// O jogador clica nos pontos na ordem indicada; a cada par completado, um QTE
// de "dar o nó" (anel que encolhe — apertar ESPAÇO no tempo certo) define a
// qualidade (perfeito/bom/ruim). Afeta a pontuação, não bloqueia o progresso.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { DadosMinigame } from '../utils/config';
import { Sfx } from '../utils/audio';

const PARES = 5;

interface PontoSutura {
  x: number;
  y: number;
  feito: boolean;
}

export default class MinigameSutureScene extends Phaser.Scene {
  private dados!: DadosMinigame;
  private pontos: PontoSutura[] = [];
  private indiceAtual = 0;
  private emQTE = false;
  private raioQTE = 0;
  private pontuacoes: number[] = [];
  private terminado = false;

  private gfx!: Phaser.GameObjects.Graphics;
  private txtStatus!: Phaser.GameObjects.Text;
  private rotulos: Phaser.GameObjects.Text[] = [];
  private teclaEspaco!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('MinigameSuture');
  }

  init(data: DadosMinigame): void {
    this.dados = data;
    this.pontos = [];
    this.indiceAtual = 0;
    this.emQTE = false;
    this.pontuacoes = [];
    this.terminado = false;
    this.rotulos = [];
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#20283c');
    this.cameras.main.fadeIn(300, 0, 0, 0);

    this.add.text(160, 8, 'ATENDIMENTO — MINIGAME 2/3: SUTURA', {
      fontFamily: 'monospace', fontSize: '8px', color: '#6ad46a'
    }).setOrigin(0.5);
    this.txtStatus = this.add.text(160, 20, 'CLIQUE nos pontos na ordem numerada', {
      fontFamily: 'monospace', fontSize: '7px', color: '#c8c8d4'
    }).setOrigin(0.5);

    // Gera os pares de pontos ao longo do ferimento (linha diagonal),
    // alternando os lados (entrada de um lado, saída do outro).
    const ini = new Phaser.Math.Vector2(100, 70);
    const fim = new Phaser.Math.Vector2(220, 130);
    const dirNormal = new Phaser.Math.Vector2(fim.y - ini.y, -(fim.x - ini.x)).normalize();
    for (let i = 0; i < PARES; i++) {
      const t = 0.12 + (i / (PARES - 1)) * 0.76;
      const base = new Phaser.Math.Vector2(
        Phaser.Math.Linear(ini.x, fim.x, t),
        Phaser.Math.Linear(ini.y, fim.y, t)
      );
      const lado = i % 2 === 0 ? 1 : -1; // alterna o lado de entrada
      this.pontos.push({ x: base.x + dirNormal.x * 14 * lado, y: base.y + dirNormal.y * 14 * lado, feito: false });
      this.pontos.push({ x: base.x - dirNormal.x * 14 * lado, y: base.y - dirNormal.y * 14 * lado, feito: false });
    }

    // Rótulos numerados 1..10
    this.pontos.forEach((p, i) => {
      const t = this.add.text(p.x, p.y - 10, String(i + 1), {
        fontFamily: 'monospace', fontSize: '7px', color: '#ffffff'
      }).setOrigin(0.5);
      this.rotulos.push(t);
    });

    this.gfx = this.add.graphics();
    this.teclaEspaco = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Clique nos pontos
    this.input.on('pointerdown', (ponteiro: Phaser.Input.Pointer) => {
      if (this.emQTE || this.terminado) return;
      const alvo = this.pontos[this.indiceAtual];
      const dist = Phaser.Math.Distance.Between(ponteiro.worldX, ponteiro.worldY, alvo.x, alvo.y);
      if (dist <= 8) {
        alvo.feito = true;
        this.indiceAtual++;
        Sfx.clique();
        // A cada par completo (índice par após incremento), QTE de "dar o nó"
        if (this.indiceAtual % 2 === 0) this.iniciarQTE();
        if (this.indiceAtual >= this.pontos.length && !this.emQTE) this.finalizar();
      } else {
        // Ponto errado: aviso sonoro, sem penalidade dura
        Sfx.dano();
        this.txtStatus.setText('Ordem errada! Siga a numeracao.');
      }
    });
  }

  update(_tempo: number, delta: number): void {
    if (this.emQTE) {
      // Anel encolhe; apertar ESPAÇO perto do círculo-alvo define a qualidade
      this.raioQTE -= 22 * (delta / 1000);
      if (Phaser.Input.Keyboard.JustDown(this.teclaEspaco)) {
        this.avaliarQTE(Math.abs(this.raioQTE - 8));
      } else if (this.raioQTE <= 3) {
        this.avaliarQTE(99); // deixou passar: ruim
      }
    }
    this.desenhar();
  }

  private iniciarQTE(): void {
    this.emQTE = true;
    this.raioQTE = 20;
    this.txtStatus.setText('DE O NO: aperte ESPACO quando o anel encostar no circulo!');
  }

  private avaliarQTE(erro: number): void {
    this.emQTE = false;
    let qualidade: string;
    let pontosGanhos: number;
    if (erro <= 2.2) { qualidade = 'PERFEITO'; pontosGanhos = 100; Sfx.sucesso(); }
    else if (erro <= 5.5) { qualidade = 'BOM'; pontosGanhos = 60; Sfx.coleta(); }
    else { qualidade = 'RUIM'; pontosGanhos = 20; Sfx.dano(); }
    this.pontuacoes.push(pontosGanhos);
    this.txtStatus.setText(`No ${qualidade}! Continue nos proximos pontos.`);

    if (this.indiceAtual >= this.pontos.length) this.finalizar();
  }

  private finalizar(): void {
    if (this.terminado) return;
    this.terminado = true;
    const media = this.pontuacoes.reduce((a, b) => a + b, 0) / Math.max(1, this.pontuacoes.length);
    const detalhe = media >= 85 ? 'Sutura PERFEITA!' : media >= 50 ? 'Sutura BOA.' : 'Sutura feita (precisa praticar).';
    this.dados.resultados.push({ nome: 'Sutura', sucesso: true, detalhe });
    this.txtStatus.setText(detalhe);
    Sfx.sucesso();
    this.time.delayedCall(1300, () => this.scene.start('MinigameNebulization', this.dados));
  }

  private desenhar(): void {
    const g = this.gfx;
    g.clear();

    // Pele ao redor do ferimento
    g.fillStyle(0xf0c8a0); g.fillRect(60, 44, 200, 112);

    // Ferimento (linha irregular)
    g.lineStyle(3, 0xc84a4a);
    g.beginPath();
    g.moveTo(100, 70);
    g.lineTo(130, 88);
    g.lineTo(155, 96);
    g.lineTo(185, 114);
    g.lineTo(220, 130);
    g.strokePath();

    // Fios de sutura já feitos (liga cada par concluído)
    g.lineStyle(1, 0x2b3a5c);
    for (let i = 0; i + 1 < this.indiceAtual; i += 2) {
      const a = this.pontos[i];
      const b = this.pontos[i + 1];
      g.lineBetween(a.x, a.y, b.x, b.y);
    }

    // Pontos de sutura
    this.pontos.forEach((p, i) => {
      if (p.feito) {
        g.fillStyle(0x2b8a5c); g.fillCircle(p.x, p.y, 4);
      } else if (i === this.indiceAtual && !this.emQTE) {
        // Alvo atual pulsando
        const pulso = 4 + Math.sin(this.time.now / 130) * 1.5;
        g.fillStyle(0xe8d46a); g.fillCircle(p.x, p.y, pulso);
        g.lineStyle(1, 0xffffff); g.strokeCircle(p.x, p.y, pulso + 2);
      } else {
        g.fillStyle(0x8a94a8); g.fillCircle(p.x, p.y, 3);
      }
      this.rotulos[i].setVisible(!p.feito);
    });

    // QTE do nó (no último ponto clicado)
    if (this.emQTE) {
      const p = this.pontos[this.indiceAtual - 1];
      g.lineStyle(1, 0x6ad46a); g.strokeCircle(p.x, p.y, 8);         // círculo-alvo
      g.lineStyle(2, 0xffffff); g.strokeCircle(p.x, p.y, Math.max(3, this.raioQTE)); // anel encolhendo
    }
  }
}
