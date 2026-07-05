// ---------------------------------------------------------------------------
// Virus.ts — inimigos voadores: Vironte e Vironte-X.
// Vironte: flutua em padrão senoidal horizontal, ignora colisão com o chão.
// Vironte-X: mesma lógica, porém mais rápido e com variação aleatória de altura.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';

export default class Virus extends Phaser.Physics.Arcade.Sprite {
  /** Vida: Vironte comum = 1 acerto; Vironte-X = 2 acertos (consistente por tipo). */
  vida: number;

  private variante: boolean;      // true = Vironte-X
  private xBase: number;
  private yBase: number;
  private tempoVida = 0;          // acumulador para o padrão senoidal
  private alcanceX: number;       // amplitude do vaivém horizontal
  private velocidadeAngular: number;
  private amplitudeY: number;
  private proximaVariacao = 0;    // Vironte-X: quando sortear nova altura

  constructor(scene: Phaser.Scene, x: number, y: number, variante: boolean) {
    super(scene, x, y, variante ? 'vironte-x' : 'vironte', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.variante = variante;
    this.vida = variante ? 2 : 1;
    this.xBase = x;
    this.yBase = y;
    this.alcanceX = 44;
    this.velocidadeAngular = variante ? 2.6 : 1.5; // Vironte-X é mais rápido
    this.amplitudeY = 10;
    this.tempoVida = Math.random() * Math.PI * 2; // desfase inicial aleatório

    // Voador: ignora gravidade e colisão com o chão
    const corpo = this.body as Phaser.Physics.Arcade.Body;
    corpo.setAllowGravity(false);
    corpo.setSize(12, 12);

    this.anims.play(`${variante ? 'vironte-x' : 'vironte'}-anda`, true);
  }

  atualizar(delta: number): void {
    if (!this.active) return;
    this.tempoVida += (delta / 1000) * this.velocidadeAngular;

    // Padrão senoidal: vaivém horizontal + flutuação vertical
    const novoX = this.xBase + Math.sin(this.tempoVida) * this.alcanceX;
    this.setFlipX(novoX < this.x); // vira para a direção do movimento
    this.x = novoX;
    this.y = this.yBase + Math.sin(this.tempoVida * 2.3) * this.amplitudeY;

    // Vironte-X: varia a altura-base aleatoriamente de tempos em tempos
    if (this.variante) {
      this.proximaVariacao -= delta;
      if (this.proximaVariacao <= 0) {
        this.proximaVariacao = 900 + Math.random() * 1200;
        const alvo = Phaser.Math.Clamp(this.yBase + Phaser.Math.Between(-24, 24), 48, 140);
        this.scene.tweens.add({ targets: this, yBase: alvo, duration: 500, ease: 'Sine.easeInOut' });
      }
    }
  }

  /** Recebe um acerto de vacina. Retorna true se foi neutralizado. */
  levarTiro(): boolean {
    this.vida--;
    if (this.vida <= 0) return true;
    // Feedback de acerto sem neutralizar: pisca branco
    // (Phaser 4: cor e modo de tint são configurados separadamente)
    this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(80, () => this.active && this.clearTint());
    return false;
  }
}
