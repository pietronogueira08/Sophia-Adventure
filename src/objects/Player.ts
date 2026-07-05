// ---------------------------------------------------------------------------
// Player.ts — Sophia, a protagonista.
// Movimentação com aceleração suave, pulo (com coyote time), ataque "Vacina"
// (projétil de seringa) e sistema de imunidade com invulnerabilidade breve.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import { IMUNIDADE_MAXIMA, PULO_DUPLO_ATIVADO } from '../utils/config';
import { Sfx } from '../utils/audio';

const VELOCIDADE_MAX = 95;
const ACELERACAO = 700;
const ARRASTO = 750;
const FORCA_PULO = -268;
const FORCA_PULO_DUPLO = -240;
const COYOTE_MS = 90;          // tolerância de pulo após sair da borda
const COOLDOWN_ATAQUE_MS = 350;
const INVULNERAVEL_MS = 1200;  // tempo de invulnerabilidade após dano

export default class Player extends Phaser.Physics.Arcade.Sprite {
  imunidade: number = IMUNIDADE_MAXIMA;

  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private teclaA: Phaser.Input.Keyboard.Key;
  private teclaD: Phaser.Input.Keyboard.Key;
  private teclaX: Phaser.Input.Keyboard.Key;
  private teclaJ: Phaser.Input.Keyboard.Key;
  private teclaEspaco: Phaser.Input.Keyboard.Key;

  private projeteis: Phaser.Physics.Arcade.Group;
  private ultimoNoChao = 0;      // timestamp da última vez no chão (coyote time)
  private proximoAtaque = 0;     // timestamp em que pode atacar de novo
  private invulneravelAte = 0;   // timestamp até quando está invulnerável
  private puloDuploUsado = false;
  private atacandoAte = 0;       // mantém o quadro de ataque visível por um instante
  morta = false;

  constructor(scene: Phaser.Scene, x: number, y: number, projeteis: Phaser.Physics.Arcade.Group) {
    super(scene, x, y, 'sophia', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.projeteis = projeteis;
    this.setCollideWorldBounds(false);
    // Corpo de colisão um pouco menor que o sprite (mais justo para o jogador)
    const corpo = this.body as Phaser.Physics.Arcade.Body;
    corpo.setSize(10, 22);
    corpo.setOffset(3, 2);
    corpo.setMaxVelocity(VELOCIDADE_MAX, 420);
    corpo.setDragX(ARRASTO);

    const teclado = scene.input.keyboard!;
    this.cursors = teclado.createCursorKeys();
    this.teclaA = teclado.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.teclaD = teclado.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.teclaX = teclado.addKey(Phaser.Input.Keyboard.KeyCodes.X);
    this.teclaJ = teclado.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.teclaEspaco = teclado.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  /** Atualização por quadro: entrada, física e animações. */
  atualizar(tempo: number): void {
    if (this.morta) return;
    const corpo = this.body as Phaser.Physics.Arcade.Body;
    const noChao = corpo.blocked.down || corpo.touching.down;

    if (noChao) {
      this.ultimoNoChao = tempo;
      this.puloDuploUsado = false;
    }

    // --- Movimento horizontal (aceleração suave) ---
    const esquerda = this.cursors.left.isDown || this.teclaA.isDown;
    const direita = this.cursors.right.isDown || this.teclaD.isDown;
    if (esquerda && !direita) {
      this.setAccelerationX(-ACELERACAO);
      this.setFlipX(true);
    } else if (direita && !esquerda) {
      this.setAccelerationX(ACELERACAO);
      this.setFlipX(false);
    } else {
      this.setAccelerationX(0);
    }

    // --- Pulo (espaço ou seta para cima), com coyote time ---
    const apertouPulo =
      Phaser.Input.Keyboard.JustDown(this.teclaEspaco) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up);
    if (apertouPulo) {
      if (noChao || tempo - this.ultimoNoChao < COYOTE_MS) {
        this.setVelocityY(FORCA_PULO);
        Sfx.pulo();
      } else if (PULO_DUPLO_ATIVADO && !this.puloDuploUsado) {
        // Upgrade opcional: pulo duplo (flag em config.ts, desativado por padrão)
        this.setVelocityY(FORCA_PULO_DUPLO);
        this.puloDuploUsado = true;
        Sfx.pulo();
      }
    }
    // Pulo variável: soltar o botão corta a subida
    const seguraPulo = this.teclaEspaco.isDown || this.cursors.up.isDown;
    if (!seguraPulo && corpo.velocity.y < -110) {
      this.setVelocityY(-110);
    }

    // --- Ataque "Vacina" (X ou J) ---
    if ((this.teclaX.isDown || this.teclaJ.isDown) && tempo >= this.proximoAtaque) {
      this.atacar(tempo);
    }

    // --- Animações ---
    this.atualizarAnimacao(tempo, noChao, corpo);

    // --- Piscar durante invulnerabilidade ---
    if (tempo < this.invulneravelAte) {
      this.setAlpha(Math.floor(tempo / 80) % 2 === 0 ? 0.35 : 1);
    } else {
      this.setAlpha(1);
    }
  }

  private atualizarAnimacao(tempo: number, noChao: boolean, corpo: Phaser.Physics.Arcade.Body): void {
    if (tempo < this.atacandoAte) {
      this.anims.play('sophia-ataque', true);
      return;
    }
    if (!noChao) {
      this.anims.play(corpo.velocity.y < 0 ? 'sophia-sobe' : 'sophia-cai', true);
    } else if (Math.abs(corpo.velocity.x) > 12) {
      this.anims.play('sophia-corre', true);
    } else {
      this.anims.play('sophia-idle', true);
    }
  }

  /** Dispara o projétil de vacina na direção em que Sophia está virada. */
  private atacar(tempo: number): void {
    this.proximoAtaque = tempo + COOLDOWN_ATAQUE_MS;
    this.atacandoAte = tempo + 180;
    const dir = this.flipX ? -1 : 1;

    const proj = this.projeteis.get(this.x + dir * 10, this.y - 2, 'projetil-vacina') as Phaser.Physics.Arcade.Image | null;
    if (!proj) return;
    proj.setActive(true).setVisible(true);
    proj.setFlipX(dir < 0);
    const corpoProj = proj.body as Phaser.Physics.Arcade.Body;
    corpoProj.reset(this.x + dir * 10, this.y - 2);
    corpoProj.setAllowGravity(false);
    corpoProj.setVelocityX(dir * 230);
    Sfx.ataque();
  }

  /**
   * Aplica dano à Sophia (com knockback e invulnerabilidade temporária).
   * Retorna true se a imunidade zerou (derrota).
   */
  receberDano(tempo: number, origemX?: number): boolean {
    if (tempo < this.invulneravelAte || this.morta) return false;
    this.imunidade--;
    this.invulneravelAte = tempo + INVULNERAVEL_MS;
    Sfx.dano();

    // Knockback para longe da origem do dano
    const dir = origemX !== undefined && origemX > this.x ? -1 : 1;
    this.setVelocity(dir * 120, -160);
    this.anims.play('sophia-dano', true);
    this.atacandoAte = 0;

    if (this.imunidade <= 0) {
      this.morta = true;
      this.anims.play('sophia-derrota', true);
      this.setAccelerationX(0);
      return true;
    }
    return false;
  }

  /** Restaura segmentos de imunidade (Kit de Primeiros Socorros). */
  curar(qtde: number): void {
    this.imunidade = Math.min(IMUNIDADE_MAXIMA, this.imunidade + qtde);
  }
}
