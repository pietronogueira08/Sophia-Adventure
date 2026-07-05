// ---------------------------------------------------------------------------
// Bacteria.ts — inimigos terrestres: Bacilo, Bacilo Duplo e Bacilo mini.
// Bacilo: anda em linha reta, inverte ao encontrar borda ou parede.
// Bacilo Duplo: ao levar o primeiro tiro, divide-se em 2 Bacilos menores
// e mais lentos antes de ser eliminado de vez.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';

export type TipoBacteria = 'bacilo' | 'bacilo-duplo' | 'bacilo-mini';

const VELOCIDADES: Record<TipoBacteria, number> = {
  bacilo: 30,
  'bacilo-duplo': 24,
  'bacilo-mini': 18 // menores e mais lentos, conforme especificação
};

export default class Bacteria extends Phaser.Physics.Arcade.Sprite {
  tipoBacteria: TipoBacteria;
  /** Bacilo comum/mini = 1 acerto. Bacilo Duplo = 1 acerto para dividir. */
  vida = 1;

  private direcao: 1 | -1 = -1;
  private temChaoEm: (x: number, y: number) => boolean;
  private proximaChecagem = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    tipo: TipoBacteria,
    temChaoEm: (x: number, y: number) => boolean
  ) {
    super(scene, x, y, tipo, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.tipoBacteria = tipo;
    this.temChaoEm = temChaoEm;
    this.direcao = Math.random() < 0.5 ? -1 : 1;

    const corpo = this.body as Phaser.Physics.Arcade.Body;
    corpo.setSize(this.width - 2, this.height - 1);
    this.anims.play(`${tipo}-anda`, true);
  }

  atualizar(tempo: number): void {
    if (!this.active) return;
    const corpo = this.body as Phaser.Physics.Arcade.Body;

    // Inverte ao bater em parede
    if (corpo.blocked.left) this.direcao = 1;
    else if (corpo.blocked.right) this.direcao = -1;

    // Inverte ao chegar na borda da plataforma (checa se há chão logo à frente)
    if ((corpo.blocked.down || corpo.touching.down) && tempo >= this.proximaChecagem) {
      this.proximaChecagem = tempo + 80;
      const frenteX = this.x + this.direcao * (this.width / 2 + 3);
      const abaixoY = this.y + this.height / 2 + 6;
      if (!this.temChaoEm(frenteX, abaixoY)) {
        this.direcao = this.direcao === 1 ? -1 : 1;
      }
    }

    this.setVelocityX(this.direcao * VELOCIDADES[this.tipoBacteria]);
    this.setFlipX(this.direcao === 1);
  }

  /**
   * Recebe um acerto de vacina.
   * Retorna 'neutralizada' quando deve ser removida, ou 'dividiu' quando um
   * Bacilo Duplo se partiu (a cena cria os 2 minis a partir da posição atual).
   */
  levarTiro(): 'neutralizada' | 'dividiu' {
    if (this.tipoBacteria === 'bacilo-duplo') {
      return 'dividiu';
    }
    return 'neutralizada';
  }
}
