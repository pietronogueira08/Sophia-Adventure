// ---------------------------------------------------------------------------
// BasePhaseScene.ts — cena-base de TODAS as 10 fases.
// Monta o mundo a partir dos dados de levels.ts: chão, plataformas (fixas,
// one-way e móveis), inimigos, coletáveis, checkpoint, porta de saída, HUD
// e transição automática para a sequência de minigames.
// ---------------------------------------------------------------------------

import Phaser from 'phaser';
import Player from '../objects/Player';
import Virus from '../objects/Virus';
import Bacteria from '../objects/Bacteria';
import { FASES, LevelData, PlatMovel, Ret } from '../utils/levels';
import { TEMAS } from '../utils/textures';
import { ALTURA_JOGO, IMUNIDADE_MAXIMA, TOTAL_FASES, DadosMinigame } from '../utils/config';
import { Sfx, tocarMusica, pararMusica } from '../utils/audio';

/** Chave de cena da fase N (ex.: 3 -> "Phase03"). */
export function chaveFase(n: number): string {
  return `Phase${String(n).padStart(2, '0')}`;
}

interface DadosInicioFase {
  doCheckpoint?: boolean;
}

interface MovelAtivo {
  sprite: Phaser.Physics.Arcade.Image;
  config: PlatMovel;
  origem: number; // posição inicial no eixo de movimento
}

export default class BasePhaseScene extends Phaser.Scene {
  protected numeroFase: number;

  private nivel!: LevelData;
  private jogador!: Player;
  private projeteis!: Phaser.Physics.Arcade.Group;
  private virus: Virus[] = [];
  private bacterias: Bacteria[] = [];
  private grupoInimigos!: Phaser.Physics.Arcade.Group;
  private moveis: MovelAtivo[] = [];
  private retsSolidos: Ret[] = [];
  private particulas!: Phaser.GameObjects.Particles.ParticleEmitter;

  private checkpointAtivo = false;
  private comecarDoCheckpoint = false;
  private vacinasColetadas = 0;
  private fimDeFase = false;
  private solidos!: Phaser.Physics.Arcade.StaticGroup;
  private oneWay!: Phaser.Physics.Arcade.StaticGroup;

  // HUD
  private hudSegmentos: Phaser.GameObjects.Rectangle[] = [];
  private hudVacinas!: Phaser.GameObjects.Text;

  constructor(numeroFase: number) {
    super(chaveFase(numeroFase));
    this.numeroFase = numeroFase;
  }

  init(data: DadosInicioFase): void {
    this.comecarDoCheckpoint = !!data?.doCheckpoint;
    // Zera estado (cenas do Phaser são reutilizadas entre restarts)
    this.virus = [];
    this.bacterias = [];
    this.moveis = [];
    this.retsSolidos = [];
    this.hudSegmentos = [];
    this.checkpointAtivo = this.comecarDoCheckpoint;
    this.vacinasColetadas = 0;
    this.fimDeFase = false;
  }

  create(): void {
    this.nivel = FASES[this.numeroFase - 1];
    const nivel = this.nivel;
    const paleta = TEMAS[nivel.tema];

    // --- Fundo e decoração temática ---
    this.cameras.main.setBackgroundColor(paleta.fundo);
    this.criarDecoracao();

    // --- Água (floresta): faixa azul no fundo, visível nos buracos ---
    if (nivel.agua) {
      this.add.rectangle(nivel.largura / 2, 174, nivel.largura, 12, 0x3b6fd4).setDepth(-1);
      this.add.rectangle(nivel.largura / 2, 169, nivel.largura, 2, 0x8ab8f0).setDepth(-1);
    }

    // --- Plataformas sólidas (chão) e one-way (flutuantes) ---
    const solidos = this.physics.add.staticGroup();
    this.solidos = solidos;
    for (const ret of nivel.chao) {
      const ts = this.add.tileSprite(ret.x + ret.w / 2, ret.y + ret.h / 2, ret.w, ret.h, `tile-${nivel.tema}`);
      solidos.add(ts);
      this.retsSolidos.push(ret);
    }
    const oneWay = this.physics.add.staticGroup();
    this.oneWay = oneWay;
    for (const ret of nivel.plataformas) {
      const ts = this.add.tileSprite(ret.x + ret.w / 2, ret.y + ret.h / 2, ret.w, ret.h, `tile-${nivel.tema}`);
      oneWay.add(ts);
      const corpo = ts.body as Phaser.Physics.Arcade.StaticBody;
      // One-way: só colide por cima (dá para atravessar pulando por baixo)
      corpo.checkCollision.down = false;
      corpo.checkCollision.left = false;
      corpo.checkCollision.right = false;
      this.retsSolidos.push(ret);
    }

    // --- Plataformas móveis (elevadores, macas, esteiras, troncos) ---
    for (const cfg of nivel.moveis) {
      const sprite = this.physics.add.image(cfg.x, cfg.y, 'plataforma-movel');
      const corpo = sprite.body as Phaser.Physics.Arcade.Body;
      corpo.setAllowGravity(false);
      corpo.setImmovable(true);
      if (cfg.eixo === 'h') corpo.setVelocityX(cfg.velocidade);
      else corpo.setVelocityY(cfg.velocidade);
      this.moveis.push({ sprite, config: cfg, origem: cfg.eixo === 'h' ? cfg.x : cfg.y });
    }

    // --- Projéteis de vacina ---
    this.projeteis = this.physics.add.group({ maxSize: 8, allowGravity: false });

    // --- Partículas verdes (efeito de "cura" ao neutralizar inimigos) ---
    this.particulas = this.add.particles(0, 0, 'particula-verde', {
      speed: { min: 30, max: 90 },
      lifespan: 450,
      quantity: 12,
      scale: { start: 1, end: 0 },
      emitting: false
    });
    this.particulas.setDepth(5);

    // --- Sophia ---
    const inicio = this.comecarDoCheckpoint ? nivel.checkpoint : nivel.inicio;
    this.jogador = new Player(this, inicio.x, inicio.y - 14, this.projeteis);
    this.jogador.setDepth(4);

    // --- Inimigos ---
    this.grupoInimigos = this.physics.add.group();
    const temChaoEm = (x: number, y: number) =>
      this.retsSolidos.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    for (const spawn of nivel.inimigos) {
      if (spawn.tipo === 'vironte' || spawn.tipo === 'vironte-x') {
        const v = new Virus(this, spawn.x, spawn.y, spawn.tipo === 'vironte-x');
        v.setDepth(3);
        this.virus.push(v);
        this.grupoInimigos.add(v);
      } else {
        const b = new Bacteria(this, spawn.x, spawn.y, spawn.tipo, temChaoEm);
        b.setDepth(3);
        this.bacterias.push(b);
        this.grupoInimigos.add(b);
      }
    }
    // Guarda a função de checagem de chão para os minis criados na divisão
    this.data.set('temChaoEm', temChaoEm);

    // --- Coletáveis ---
    const grupoVacinas = this.physics.add.staticGroup();
    for (const p of nivel.vacinas) grupoVacinas.add(this.add.image(p.x, p.y, 'item-vacina'));
    const grupoKits = this.physics.add.staticGroup();
    for (const p of nivel.kits) grupoKits.add(this.add.image(p.x, p.y, 'item-kit'));

    // --- Checkpoint e porta de saída ---
    const flagCheckpoint = this.physics.add.staticImage(
      nivel.checkpoint.x, nivel.checkpoint.y,
      this.checkpointAtivo ? 'checkpoint-ativo' : 'checkpoint'
    );
    const porta = this.physics.add.staticImage(nivel.saida.x, nivel.saida.y, 'porta-saida');

    // --- Colisões e sobreposições ---
    const moveisSprites = this.moveis.map((m) => m.sprite);
    this.physics.add.collider(this.jogador, solidos);
    this.physics.add.collider(this.jogador, oneWay);
    this.physics.add.collider(this.jogador, moveisSprites);
    for (const b of this.bacterias) {
      this.physics.add.collider(b, solidos);
      this.physics.add.collider(b, oneWay);
    }
    this.physics.add.collider(this.projeteis, solidos, (proj) => this.removerProjetil(proj as Phaser.Physics.Arcade.Image));

    this.physics.add.overlap(this.projeteis, this.grupoInimigos, (proj, inimigo) => {
      this.acertoDeVacina(proj as Phaser.Physics.Arcade.Image, inimigo as Phaser.GameObjects.Sprite);
    });
    this.physics.add.overlap(this.jogador, this.grupoInimigos, (_j, inimigo) => {
      this.danoAoJogador((inimigo as Phaser.GameObjects.Sprite).x);
    });
    this.physics.add.overlap(this.jogador, grupoVacinas, (_j, item) => {
      (item as Phaser.GameObjects.Image).destroy();
      this.vacinasColetadas++;
      Sfx.coleta();
    });
    this.physics.add.overlap(this.jogador, grupoKits, (_j, item) => {
      (item as Phaser.GameObjects.Image).destroy();
      this.jogador.curar(1);
      Sfx.coleta();
    });
    this.physics.add.overlap(this.jogador, flagCheckpoint, () => {
      if (!this.checkpointAtivo) {
        this.checkpointAtivo = true;
        flagCheckpoint.setTexture('checkpoint-ativo');
        Sfx.checkpoint();
      }
    });
    this.physics.add.overlap(this.jogador, porta, () => this.finalizarFase());

    // --- Câmera e limites do mundo ---
    this.physics.world.setBounds(0, -60, nivel.largura, ALTURA_JOGO + 120);
    this.cameras.main.setBounds(0, 0, nivel.largura, ALTURA_JOGO);
    this.cameras.main.startFollow(this.jogador, true, 0.15, 0.12);
    this.cameras.main.fadeIn(400, 0, 0, 0);

    // --- HUD ---
    this.criarHUD();

    // --- Música do tema ---
    tocarMusica(this.nivel.tema);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => pararMusica());

    // ESC volta ao menu
    this.input.keyboard!.once('keydown-ESC', () => {
      pararMusica();
      this.scene.start('Menu');
    });
  }

  update(tempo: number, delta: number): void {
    if (this.fimDeFase) return;

    this.jogador.atualizar(tempo);
    for (const v of this.virus) v.atualizar(delta);
    for (const b of this.bacterias) b.atualizar(tempo);
    this.atualizarMoveis();
    this.limparProjeteis();
    this.atualizarHUD();

    // Queda em buraco / água: perde 1 segmento e volta ao ponto seguro
    if (!this.jogador.morta && this.jogador.y > ALTURA_JOGO + 20) {
      const morreu = this.jogador.receberDano(tempo);
      if (!morreu) {
        const p = this.checkpointAtivo ? this.nivel.checkpoint : this.nivel.inicio;
        this.jogador.setPosition(p.x, p.y - 20);
        this.jogador.setVelocity(0, 0);
        this.cameras.main.flash(200, 255, 80, 80);
      }
      if (this.jogador.imunidade <= 0) this.derrota();
    }
  }

  // ------------------------------ LÓGICA -----------------------------------

  /** Vaivém das plataformas móveis (velocidade invertida nos extremos). */
  private atualizarMoveis(): void {
    for (const m of this.moveis) {
      const corpo = m.sprite.body as Phaser.Physics.Arcade.Body;
      const meio = m.config.alcance / 2;
      if (m.config.eixo === 'h') {
        if (m.sprite.x > m.origem + meio && corpo.velocity.x > 0) corpo.setVelocityX(-m.config.velocidade);
        else if (m.sprite.x < m.origem - meio && corpo.velocity.x < 0) corpo.setVelocityX(m.config.velocidade);
      } else {
        if (m.sprite.y > m.origem + meio && corpo.velocity.y > 0) corpo.setVelocityY(-m.config.velocidade);
        else if (m.sprite.y < m.origem - meio && corpo.velocity.y < 0) corpo.setVelocityY(m.config.velocidade);
      }
    }
  }

  /** Desativa projéteis que saíram da área visível. */
  private limparProjeteis(): void {
    const cam = this.cameras.main;
    for (const proj of this.projeteis.getChildren() as Phaser.Physics.Arcade.Image[]) {
      if (!proj.active) continue;
      if (proj.x < cam.scrollX - 24 || proj.x > cam.scrollX + cam.width + 24) {
        this.removerProjetil(proj);
      }
    }
  }

  private removerProjetil(proj: Phaser.Physics.Arcade.Image): void {
    proj.setActive(false).setVisible(false);
    (proj.body as Phaser.Physics.Arcade.Body).stop();
  }

  /** Projétil de vacina acertou um inimigo. */
  private acertoDeVacina(proj: Phaser.Physics.Arcade.Image, alvo: Phaser.GameObjects.Sprite): void {
    if (!proj.active || !alvo.active) return;
    this.removerProjetil(proj);

    if (alvo instanceof Virus) {
      if (alvo.levarTiro()) this.neutralizar(alvo);
      return;
    }
    if (alvo instanceof Bacteria) {
      const resultado = alvo.levarTiro();
      if (resultado === 'dividiu') {
        // Bacilo Duplo: divide-se em 2 Bacilos menores e mais lentos
        const temChaoEm = this.data.get('temChaoEm') as (x: number, y: number) => boolean;
        for (const dx of [-7, 7]) {
          const mini = new Bacteria(this, alvo.x + dx, alvo.y - 4, 'bacilo-mini', temChaoEm);
          mini.setDepth(3);
          mini.setVelocity(dx * 6, -80); // pequeno "pulo" ao se dividir
          this.bacterias.push(mini);
          this.grupoInimigos.add(mini);
          this.physics.add.collider(mini, this.solidos);
          this.physics.add.collider(mini, this.oneWay);
        }
        this.neutralizar(alvo, false);
        Sfx.inimigoNeutralizado();
        return;
      }
      this.neutralizar(alvo);
    }
  }

  /** Remove o inimigo com a explosão de partículas verdes (tema de cura). */
  private neutralizar(alvo: Phaser.GameObjects.Sprite, comSom = true): void {
    this.particulas.explode(12, alvo.x, alvo.y);
    if (comSom) Sfx.inimigoNeutralizado();
    const idxV = this.virus.indexOf(alvo as Virus);
    if (idxV >= 0) this.virus.splice(idxV, 1);
    const idxB = this.bacterias.indexOf(alvo as Bacteria);
    if (idxB >= 0) this.bacterias.splice(idxB, 1);
    alvo.destroy();
  }

  /** Sophia encostou em um inimigo. */
  private danoAoJogador(origemX: number): void {
    if (this.fimDeFase || this.jogador.morta) return;
    const morreu = this.jogador.receberDano(this.time.now, origemX);
    if (morreu) this.derrota();
  }

  /** Imunidade zerou: mostra derrota e reinicia a fase atual. */
  private derrota(): void {
    if (this.fimDeFase) return;
    this.fimDeFase = true;
    pararMusica();
    Sfx.falha();
    this.physics.pause();
    this.cameras.main.fadeOut(900, 0, 0, 0);
    this.time.delayedCall(1000, () => {
      this.scene.start('GameOver', {
        fase: this.numeroFase,
        doCheckpoint: this.checkpointAtivo
      });
    });
  }

  /** Chegou à porta: transição automática para a sequência de minigames. */
  private finalizarFase(): void {
    if (this.fimDeFase) return;
    this.fimDeFase = true;
    pararMusica();
    Sfx.sucesso();
    this.jogador.anims.play('sophia-vitoria');
    this.jogador.setVelocity(0, 0);
    this.jogador.setAcceleration(0, 0);
    this.physics.pause();

    const dados: DadosMinigame = {
      fase: this.numeroFase,
      imunidade: this.jogador.imunidade,
      vacinasColetadas: this.vacinasColetadas,
      resultados: []
    };
    this.cameras.main.fadeOut(700, 255, 255, 255);
    this.time.delayedCall(800, () => this.scene.start('MinigameBloodDraw', dados));
  }

  // ------------------------------ VISUAL -----------------------------------

  /** Decoração de fundo simples por tema (paralaxe leve). */
  private criarDecoracao(): void {
    const paleta = TEMAS[this.nivel.tema];
    const cor = Phaser.Display.Color.HexStringToColor(paleta.tileEscuro).color;
    for (let x = 60; x < this.nivel.largura; x += 130) {
      let deco: Phaser.GameObjects.Shape;
      switch (this.nivel.tema) {
        case 'hospital':
        case 'clinica':
          // Janelas / quadros nas paredes
          deco = this.add.rectangle(x, 52 + (x % 3) * 14, 22, 26, cor, 0.25);
          break;
        case 'floresta':
          // Árvores ao fundo
          this.add.rectangle(x, 130, 8, 50, 0x8a5a2b, 0.35).setScrollFactor(0.6).setDepth(-2);
          deco = this.add.ellipse(x, 96, 44, 44, cor, 0.3);
          break;
        case 'casas':
          // Silhuetas de casas distantes
          this.add.triangle(x, 92, 0, 24, 22, 0, 44, 24, cor, 0.3).setScrollFactor(0.6).setDepth(-2);
          deco = this.add.rectangle(x, 122, 40, 36, cor, 0.22);
          break;
      }
      deco.setScrollFactor(0.6).setDepth(-2);
    }
  }

  /** HUD fixo na tela: imunidade, vacinas e indicador de fase. */
  private criarHUD(): void {
    // Fundo do HUD
    this.add.rectangle(0, 0, 320, 16, 0x10141f, 0.55).setOrigin(0, 0).setScrollFactor(0).setDepth(10);

    // Rótulo + segmentos de imunidade
    this.add.text(4, 4, 'IMUN', { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff' })
      .setScrollFactor(0).setDepth(10);
    for (let i = 0; i < IMUNIDADE_MAXIMA; i++) {
      const seg = this.add.rectangle(34 + i * 12, 8, 10, 8, 0x6ad46a)
        .setScrollFactor(0).setDepth(10);
      this.hudSegmentos.push(seg);
    }

    // Contador de vacinas
    this.add.image(102, 8, 'item-vacina').setScrollFactor(0).setDepth(10);
    this.hudVacinas = this.add.text(110, 4, 'x0', { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff' })
      .setScrollFactor(0).setDepth(10);

    // Indicador de fase
    this.add.text(316, 4, `Fase ${this.numeroFase}/${TOTAL_FASES}`, {
      fontFamily: 'monospace', fontSize: '8px', color: '#ffffff'
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(10);
  }

  private atualizarHUD(): void {
    for (let i = 0; i < this.hudSegmentos.length; i++) {
      this.hudSegmentos[i].setFillStyle(i < this.jogador.imunidade ? 0x6ad46a : 0x3a3f4f);
    }
    this.hudVacinas.setText(`x${this.vacinasColetadas}`);
  }
}
