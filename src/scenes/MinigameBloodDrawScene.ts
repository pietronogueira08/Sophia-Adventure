// ---------------------------------------------------------------------------
// MinigameBloodDrawScene.ts — Minigame 1/3: Tirar Sangue.
// Etapa 1 (inserção): controle o ângulo (setas) e a profundidade (segurar
// ESPAÇO) da agulha. Zona verde = veia (acerto); amarela = raso demais;
// vermelha = fundo demais ("perdeu a veia", reinicia a tentativa).
// Etapa 2 (extração): mantenha a barra de cautela na faixa ideal por alguns
// segundos. Puxar rápido demais = hemólise (falha).
// 3 tentativas falhas = perde 1 segmento de imunidade (não bloqueia progresso).
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { DadosMinigame } from '../utils/config';
import { Sfx } from '../utils/audio';

const MAX_TENTATIVAS = 3;
const ANGULO_MAX = 35;            // graus a partir da vertical
const PROFUNDIDADE_MAX = 78;
const TEMPO_EXTRACAO = 3.5;       // segundos acumulados na faixa ideal
const FAIXA_IDEAL: [number, number] = [40, 70];
const LIMITE_HEMOLISE = 88;

type Etapa = 'inserir' | 'extrair' | 'fim';

export default class MinigameBloodDrawScene extends Phaser.Scene {
  private dados!: DadosMinigame;
  private etapa: Etapa = 'inserir';
  private tentativasFalhas = 0;

  // Etapa 1
  private angulo = 0;              // graus (0 = vertical, positivo = direita)
  private profundidade = 0;
  private veiaX = 172;
  private readonly veiaY = 112;
  private readonly veiaRaio = 9;
  private readonly pivoX = 150;
  private readonly pivoY = 58;

  // Etapa 2
  private cautela = 0;             // 0..100
  private progressoExtracao = 0;   // segundos na faixa ideal

  private gfx!: Phaser.GameObjects.Graphics;
  private txtStatus!: Phaser.GameObjects.Text;
  private txtTentativas!: Phaser.GameObjects.Text;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private teclaEspaco!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('MinigameBloodDraw');
  }

  init(data: DadosMinigame): void {
    this.dados = data;
    this.etapa = 'inserir';
    this.tentativasFalhas = 0;
    this.angulo = 0;
    this.profundidade = 0;
    this.cautela = 0;
    this.progressoExtracao = 0;
    // Posição da veia varia levemente a cada fase (rejogabilidade)
    this.veiaX = 160 + Math.floor(Math.random() * 32);
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#20283c');
    this.cameras.main.fadeIn(300, 0, 0, 0);

    this.add.text(160, 8, 'ATENDIMENTO — MINIGAME 1/3: TIRAR SANGUE', {
      fontFamily: 'monospace', fontSize: '8px', color: '#6ad46a'
    }).setOrigin(0.5);
    this.txtStatus = this.add.text(160, 20, 'SETAS: angulo · SEGURE ESPACO: inserir a agulha na VEIA (verde)', {
      fontFamily: 'monospace', fontSize: '7px', color: '#c8c8d4'
    }).setOrigin(0.5);
    this.txtTentativas = this.add.text(6, 170, '', {
      fontFamily: 'monospace', fontSize: '7px', color: '#e0b060'
    });

    this.gfx = this.add.graphics();
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.teclaEspaco = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  update(_tempo: number, delta: number): void {
    const dt = delta / 1000;
    if (this.etapa === 'inserir') this.atualizarInsercao(dt);
    else if (this.etapa === 'extrair') this.atualizarExtracao(dt);
    this.desenhar();
    this.txtTentativas.setText(`Tentativas falhas: ${this.tentativasFalhas}/${MAX_TENTATIVAS}`);
  }

  // ------------------------------ ETAPA 1 ----------------------------------

  private atualizarInsercao(dt: number): void {
    // Controle de ângulo com as setas
    if (this.cursors.left.isDown) this.angulo = Math.max(-ANGULO_MAX, this.angulo - 55 * dt);
    if (this.cursors.right.isDown) this.angulo = Math.min(ANGULO_MAX, this.angulo + 55 * dt);

    // Profundidade: segura ESPAÇO para inserir, solta para recuar
    if (this.teclaEspaco.isDown) this.profundidade = Math.min(PROFUNDIDADE_MAX, this.profundidade + 42 * dt);
    else this.profundidade = Math.max(0, this.profundidade - 34 * dt);

    const ponta = this.pontaDaAgulha();

    // Zona verde: ponta dentro da veia -> inserção correta!
    const dist = Phaser.Math.Distance.Between(ponta.x, ponta.y, this.veiaX, this.veiaY);
    if (dist <= this.veiaRaio - 1) {
      this.etapa = 'extrair';
      this.cautela = 0;
      this.progressoExtracao = 0;
      Sfx.checkpoint();
      this.txtStatus.setText('NA VEIA! SEGURE ESPACO com cuidado: mantenha a barra na faixa VERDE');
      return;
    }

    // Zona vermelha: fundo demais ou fora do braço -> perdeu a veia
    if (this.profundidade > 4 && (ponta.y > 130 || ponta.x < 72 || ponta.x > 248)) {
      this.falhaTentativa('Fundo demais! Perdeu a veia. Tente de novo.');
    }
  }

  // ------------------------------ ETAPA 2 ----------------------------------

  private atualizarExtracao(dt: number): void {
    // Puxar o êmbolo: segurar sobe a "cautela", soltar desce
    if (this.teclaEspaco.isDown) this.cautela = Math.min(100, this.cautela + 46 * dt);
    else this.cautela = Math.max(0, this.cautela - 36 * dt);

    // Rápido demais = hemólise simulada
    if (this.cautela >= LIMITE_HEMOLISE) {
      this.falhaTentativa('Rapido demais! Hemolise. Tente de novo.');
      return;
    }

    // Progresso só conta dentro da faixa ideal
    if (this.cautela >= FAIXA_IDEAL[0] && this.cautela <= FAIXA_IDEAL[1]) {
      this.progressoExtracao += dt;
      if (this.progressoExtracao >= TEMPO_EXTRACAO) {
        this.concluir(true, 'Coleta perfeita!');
      }
    }
  }

  // ------------------------------ FLUXO ------------------------------------

  private falhaTentativa(msg: string): void {
    this.tentativasFalhas++;
    this.profundidade = 0;
    this.cautela = 0;
    this.progressoExtracao = 0;
    this.etapa = 'inserir';
    Sfx.dano();
    this.cameras.main.flash(150, 255, 80, 80);
    this.txtStatus.setText(msg);

    if (this.tentativasFalhas >= MAX_TENTATIVAS) {
      // Não bloqueia o progresso: perde 1 segmento de imunidade e segue
      this.dados.imunidade = Math.max(0, this.dados.imunidade - 1);
      this.concluir(false, 'A enfermeira ajudou. (-1 imunidade)');
    }
  }

  private concluir(sucesso: boolean, detalhe: string): void {
    if (this.etapa === 'fim') return;
    this.etapa = 'fim';
    if (sucesso) Sfx.sucesso(); else Sfx.falha();
    this.dados.resultados.push({ nome: 'Tirar Sangue', sucesso, detalhe });
    this.txtStatus.setText(detalhe);
    this.time.delayedCall(1300, () => this.scene.start('MinigameSuture', this.dados));
  }

  // ------------------------------ DESENHO ----------------------------------

  private pontaDaAgulha(): { x: number; y: number } {
    const rad = Phaser.Math.DegToRad(this.angulo);
    return {
      x: this.pivoX + Math.sin(rad) * this.profundidade,
      y: this.pivoY + Math.cos(rad) * this.profundidade
    };
  }

  private desenhar(): void {
    const g = this.gfx;
    g.clear();

    // --- Braço em corte transversal ---
    g.fillStyle(0xf0c8a0); g.fillRect(70, 78, 180, 82);   // pele/carne
    g.fillStyle(0xe8b890); g.fillRect(70, 78, 180, 8);    // superfície da pele
    // Zona amarela (raso demais)
    g.fillStyle(0xe8d46a, 0.35); g.fillRect(70, 86, 180, 16);
    // Zona vermelha (fundo demais)
    g.fillStyle(0xc84a4a, 0.5); g.fillRect(70, 130, 180, 30);
    // Veia-alvo (zona verde)
    g.fillStyle(0x2b8a5c); g.fillCircle(this.veiaX, this.veiaY, this.veiaRaio + 2);
    g.fillStyle(0x6ad46a); g.fillCircle(this.veiaX, this.veiaY, this.veiaRaio - 2);

    // Legenda das zonas
    if (this.etapa === 'inserir') {
      g.lineStyle(1, 0x6ad46a, 0.8);
      g.strokeCircle(this.veiaX, this.veiaY, this.veiaRaio + 4);
    }

    // --- Agulha ---
    const ponta = this.pontaDaAgulha();
    const rad = Phaser.Math.DegToRad(this.angulo);
    // Corpo da seringa (acima do pivô)
    const trasX = this.pivoX - Math.sin(rad) * 22;
    const trasY = this.pivoY - Math.cos(rad) * 22;
    g.lineStyle(5, 0xe8e8f0); g.lineBetween(trasX, trasY, this.pivoX, this.pivoY);
    g.lineStyle(1, 0xa0a0b0); g.lineBetween(this.pivoX, this.pivoY, ponta.x, ponta.y);
    g.fillStyle(0xa0a0b0); g.fillCircle(ponta.x, ponta.y, 1);

    // --- Barra de cautela (etapa de extração) ---
    if (this.etapa === 'extrair') {
      const bx = 276, by = 40, bh = 100, bw = 14;
      g.fillStyle(0x10141f); g.fillRect(bx, by, bw, bh);
      // Faixa ideal (verde) e zona de hemólise (vermelha)
      const yIdeal0 = by + bh - (FAIXA_IDEAL[1] / 100) * bh;
      const hIdeal = ((FAIXA_IDEAL[1] - FAIXA_IDEAL[0]) / 100) * bh;
      g.fillStyle(0x2b8a5c, 0.6); g.fillRect(bx, yIdeal0, bw, hIdeal);
      g.fillStyle(0xc84a4a, 0.6); g.fillRect(bx, by, bw, (1 - LIMITE_HEMOLISE / 100) * bh + 2);
      // Nível atual
      const hNivel = (this.cautela / 100) * bh;
      g.fillStyle(0xe05a5a); g.fillRect(bx + 2, by + bh - hNivel, bw - 4, hNivel);
      g.lineStyle(1, 0xffffff); g.strokeRect(bx, by, bw, bh);

      // Progresso da coleta (seringa enchendo)
      const p = Math.min(1, this.progressoExtracao / TEMPO_EXTRACAO);
      g.fillStyle(0x10141f); g.fillRect(40, 60, 12, 60);
      g.fillStyle(0x8a2020); g.fillRect(42, 60 + 58 * (1 - p), 8, 58 * p);
      g.lineStyle(1, 0xffffff); g.strokeRect(40, 60, 12, 60);
    }
  }
}
