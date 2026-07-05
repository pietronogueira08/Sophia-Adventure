// ---------------------------------------------------------------------------
// textures.ts — geração de texturas placeholder em pixel art via canvas.
// Enquanto os sprites finais não existem, todos os visuais são desenhados
// proceduralmente aqui (formas simples, paleta reduzida, bordas nítidas).
// ---------------------------------------------------------------------------

type Ctx = CanvasRenderingContext2D;

/** Cria um canvas, desenha nele e registra como textura no Phaser. */
function criarTextura(
  scene: Phaser.Scene,
  chave: string,
  largura: number,
  altura: number,
  desenhar: (ctx: Ctx) => void,
  quadros?: { nome: string | number; x: number; y: number; w: number; h: number }[]
): void {
  if (scene.textures.exists(chave)) return;
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  desenhar(ctx);
  const tex = scene.textures.addCanvas(chave, canvas);
  if (tex && quadros) {
    for (const q of quadros) tex.add(q.nome, 0, q.x, q.y, q.w, q.h);
  }
}

/** Retângulo preenchido (atalho). */
function r(ctx: Ctx, cor: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = cor;
  ctx.fillRect(x, y, w, h);
}

// ------------------------------ SOPHIA -------------------------------------

// Paleta da Sophia
const COR_CABELO = '#1a1a22';
const COR_PELE = '#f0c8a0';
const COR_JALECO = '#f4f4f8';
const COR_JALECO_SOMBRA = '#c8c8d4';
const COR_CALCA = '#3a4a6b';
const COR_ESTETO = '#2b8a5c';
const COR_BOLSO = '#3b6fd4'; // detalhe "FMC" no bolso (azul)

const SOPHIA_W = 16;
const SOPHIA_H = 24;

/**
 * Desenha um quadro da Sophia no offset indicado.
 * pose: 'idle0'|'idle1'|'run0'..'run3'|'sobe'|'cai'|'ataque'|'dano'|'vitoria'|'derrota'
 */
function desenharSophia(ctx: Ctx, ox: number, pose: string): void {
  const deitada = pose === 'derrota';
  if (deitada) {
    // Derrota: Sophia deitada (desenho horizontal simplificado).
    r(ctx, COR_JALECO, ox + 1, 18, 12, 5);
    r(ctx, COR_PELE, ox + 12, 18, 3, 4);
    r(ctx, COR_CABELO, ox + 13, 16, 3, 4);
    r(ctx, COR_CALCA, ox + 1, 20, 4, 3);
    return;
  }

  // Deslocamento vertical das pernas para a animação de corrida.
  const fase = pose.startsWith('run') ? parseInt(pose[3], 10) : -1;

  // Cabelo longo (atrás do corpo)
  r(ctx, COR_CABELO, ox + 4, 0, 8, 5); // topo da cabeça
  r(ctx, COR_CABELO, ox + 3, 2, 2, 12); // cabelo caindo à esquerda (costas)
  r(ctx, COR_CABELO, ox + 11, 2, 2, 12); // cabelo caindo à direita

  // Rosto
  r(ctx, COR_PELE, ox + 5, 3, 6, 5);
  r(ctx, COR_CABELO, ox + 5, 3, 6, 1); // franja
  r(ctx, '#222', ox + 6, 5, 1, 1); // olho
  r(ctx, '#222', ox + 9, 5, 1, 1); // olho

  // Jaleco branco (tronco)
  r(ctx, COR_JALECO, ox + 4, 8, 8, 8);
  r(ctx, COR_JALECO_SOMBRA, ox + 4, 15, 8, 1);
  // Estetoscópio no pescoço
  r(ctx, COR_ESTETO, ox + 6, 8, 1, 3);
  r(ctx, COR_ESTETO, ox + 9, 8, 1, 3);
  r(ctx, COR_ESTETO, ox + 7, 11, 2, 1);
  // Bolso peitoral com "FMC" (representado por retângulo azul)
  r(ctx, COR_BOLSO, ox + 9, 12, 3, 2);

  // Braços
  if (pose === 'ataque') {
    r(ctx, COR_JALECO, ox + 12, 9, 4, 2); // braço estendido segurando a seringa
    r(ctx, COR_PELE, ox + 15, 9, 1, 2);
  } else if (pose === 'vitoria') {
    r(ctx, COR_JALECO, ox + 2, 4, 2, 5); // braços para cima
    r(ctx, COR_JALECO, ox + 12, 4, 2, 5);
    r(ctx, COR_PELE, ox + 2, 3, 2, 1);
    r(ctx, COR_PELE, ox + 12, 3, 2, 1);
  } else {
    r(ctx, COR_JALECO, ox + 3, 9, 1, 5);
    r(ctx, COR_JALECO, ox + 12, 9, 1, 5);
  }

  // Pernas (calça azul) — variação por pose
  if (fase >= 0) {
    // Corrida: pernas alternando
    const aberta = fase % 2 === 0;
    if (aberta) {
      r(ctx, COR_CALCA, ox + 4, 16, 3, 6);
      r(ctx, COR_CALCA, ox + 9, 16, 3, 6);
      r(ctx, '#fff', ox + 4, 22, 3, 2); // tênis
      r(ctx, '#fff', ox + 9, 22, 3, 2);
    } else {
      r(ctx, COR_CALCA, ox + 6, 16, 4, 6);
      r(ctx, '#fff', ox + 6, 22, 4, 2);
    }
  } else if (pose === 'sobe' || pose === 'cai') {
    // Pulo: pernas dobradas
    r(ctx, COR_CALCA, ox + 5, 16, 3, 4);
    r(ctx, COR_CALCA, ox + 9, 16, 3, 5);
    r(ctx, '#fff', ox + 5, 20, 3, 2);
    r(ctx, '#fff', ox + 9, 21, 3, 2);
  } else {
    // Parada / ataque / dano / vitória
    r(ctx, COR_CALCA, ox + 5, 16, 3, 6);
    r(ctx, COR_CALCA, ox + 8, 16, 3, 6);
    r(ctx, '#fff', ox + 5, 22, 3, 2);
    r(ctx, '#fff', ox + 8, 22, 3, 2);
  }

  // Dano: pisca em vermelho por cima
  if (pose === 'dano') {
    ctx.fillStyle = 'rgba(255,60,60,0.45)';
    ctx.fillRect(ox, 0, SOPHIA_W, SOPHIA_H);
  }
  // Idle frame 2: leve respiração (linha extra no jaleco)
  if (pose === 'idle1') {
    r(ctx, COR_JALECO_SOMBRA, ox + 4, 8, 8, 1);
  }
}

// ------------------------------ INIMIGOS -----------------------------------

/** Desenha um vírus redondo com espículas. */
function desenharVirus(ctx: Ctx, ox: number, cor: string, corEsp: string, quadro: number): void {
  const cx = ox + 7;
  const cy = 7;
  // Espículas (giram entre os 2 quadros)
  ctx.fillStyle = corEsp;
  const pontas = quadro === 0
    ? [[7, 0], [13, 3], [13, 11], [7, 13], [1, 11], [1, 3]]
    : [[3, 1], [11, 1], [14, 7], [11, 13], [3, 13], [0, 7]];
  for (const [px, py] of pontas) ctx.fillRect(ox + px, py, 2, 2);
  // Corpo
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.arc(cx + 0.5, cy + 0.5, 5, 0, Math.PI * 2);
  ctx.fill();
  // Olhos zangados
  r(ctx, '#fff', cx - 3, cy - 2, 2, 2);
  r(ctx, '#fff', cx + 1, cy - 2, 2, 2);
  r(ctx, '#111', cx - 2, cy - 1, 1, 1);
  r(ctx, '#111', cx + 2, cy - 1, 1, 1);
}

/** Desenha uma bactéria em forma de cápsula. */
function desenharBacteria(ctx: Ctx, ox: number, w: number, h: number, cor: string, corClara: string, quadro: number): void {
  // Corpo em cápsula
  ctx.fillStyle = cor;
  ctx.fillRect(ox + 2, 1, w - 4, h - 4);
  ctx.fillRect(ox + 1, 2, w - 2, h - 6);
  // Brilho
  r(ctx, corClara, ox + 2, 2, w - 6, 2);
  // Olhos
  r(ctx, '#fff', ox + 3, 3, 2, 2);
  r(ctx, '#fff', ox + w - 6, 3, 2, 2);
  r(ctx, '#111', ox + 4, 4, 1, 1);
  r(ctx, '#111', ox + w - 5, 4, 1, 1);
  // Cílios/flagelos embaixo (alternam para simular movimento)
  ctx.fillStyle = cor;
  const passo = quadro === 0 ? 0 : 2;
  for (let x = 2 + passo; x < w - 2; x += 4) {
    ctx.fillRect(ox + x, h - 3, 1, 3);
  }
}

// ------------------------------ TILES / CENÁRIO ----------------------------

/** Paletas de tiles por tema de ambiente. */
export const TEMAS = {
  hospital: { tile: '#9fd4e8', tileEscuro: '#5a9ab5', fundo: '#dceef5', detalhe: '#ffffff', acento: '#e05a5a' },
  clinica: { tile: '#e8d4a8', tileEscuro: '#b09a6a', fundo: '#f5ead2', detalhe: '#ffffff', acento: '#7a5ae0' },
  floresta: { tile: '#6ab04c', tileEscuro: '#3e6b2a', fundo: '#bfe8b0', detalhe: '#8a5a2b', acento: '#3b6fd4' },
  casas: { tile: '#c86a4a', tileEscuro: '#8a4530', fundo: '#f5d8c2', detalhe: '#e8e8e8', acento: '#4a5ac8' }
} as const;

export type NomeTema = keyof typeof TEMAS;

function desenharTile(ctx: Ctx, tema: NomeTema): void {
  const p = TEMAS[tema];
  r(ctx, p.tile, 0, 0, 16, 16);
  r(ctx, p.detalhe, 0, 0, 16, 2); // borda superior clara (topo da plataforma)
  r(ctx, p.tileEscuro, 0, 14, 16, 2); // sombra inferior
  r(ctx, p.tileEscuro, 3, 5, 2, 2); // textura interna
  r(ctx, p.tileEscuro, 10, 9, 2, 2);
}

// ------------------------------ REGISTRO GERAL -----------------------------

/**
 * Gera TODAS as texturas placeholder do jogo.
 * Chamado uma única vez na BootScene.
 */
export function gerarTexturas(scene: Phaser.Scene): void {
  // --- Sophia: folha com 12 quadros de 16x24 ---
  const poses = ['idle0', 'idle1', 'run0', 'run1', 'run2', 'run3', 'sobe', 'cai', 'ataque', 'dano', 'vitoria', 'derrota'];
  criarTextura(
    scene, 'sophia', SOPHIA_W * poses.length, SOPHIA_H,
    (ctx) => poses.forEach((p, i) => desenharSophia(ctx, i * SOPHIA_W, p)),
    poses.map((_, i) => ({ nome: i, x: i * SOPHIA_W, y: 0, w: SOPHIA_W, h: SOPHIA_H }))
  );

  // --- Inimigos ---
  criarTextura(scene, 'vironte', 32, 15, (ctx) => {
    desenharVirus(ctx, 0, '#c84ac8', '#e88ae8', 0);
    desenharVirus(ctx, 16, '#c84ac8', '#e88ae8', 1);
  }, [{ nome: 0, x: 0, y: 0, w: 16, h: 15 }, { nome: 1, x: 16, y: 0, w: 16, h: 15 }]);

  criarTextura(scene, 'vironte-x', 32, 15, (ctx) => {
    desenharVirus(ctx, 0, '#e04a4a', '#f0a04a', 0);
    desenharVirus(ctx, 16, '#e04a4a', '#f0a04a', 1);
  }, [{ nome: 0, x: 0, y: 0, w: 16, h: 15 }, { nome: 1, x: 16, y: 0, w: 16, h: 15 }]);

  criarTextura(scene, 'bacilo', 28, 10, (ctx) => {
    desenharBacteria(ctx, 0, 14, 10, '#4a9a3a', '#8ad46a', 0);
    desenharBacteria(ctx, 14, 14, 10, '#4a9a3a', '#8ad46a', 1);
  }, [{ nome: 0, x: 0, y: 0, w: 14, h: 10 }, { nome: 1, x: 14, y: 0, w: 14, h: 10 }]);

  criarTextura(scene, 'bacilo-duplo', 36, 12, (ctx) => {
    desenharBacteria(ctx, 0, 18, 12, '#2a8a8a', '#6ad4d4', 0);
    desenharBacteria(ctx, 18, 18, 12, '#2a8a8a', '#6ad4d4', 1);
  }, [{ nome: 0, x: 0, y: 0, w: 18, h: 12 }, { nome: 1, x: 18, y: 0, w: 18, h: 12 }]);

  criarTextura(scene, 'bacilo-mini', 20, 8, (ctx) => {
    desenharBacteria(ctx, 0, 10, 8, '#6ab04c', '#a0e080', 0);
    desenharBacteria(ctx, 10, 10, 8, '#6ab04c', '#a0e080', 1);
  }, [{ nome: 0, x: 0, y: 0, w: 10, h: 8 }, { nome: 1, x: 10, y: 0, w: 10, h: 8 }]);

  // --- Projétil "vacina" (seringa pequena) ---
  criarTextura(scene, 'projetil-vacina', 8, 4, (ctx) => {
    r(ctx, '#e8e8f0', 0, 1, 5, 2); // corpo da seringa
    r(ctx, '#6ad46a', 1, 1, 3, 2); // dose verde
    r(ctx, '#a0a0b0', 5, 1, 3, 1); // agulha
  });

  // --- Coletáveis ---
  criarTextura(scene, 'item-vacina', 8, 8, (ctx) => {
    r(ctx, '#4ad4e8', 2, 0, 4, 2); // tampa do frasco
    r(ctx, '#e8f8ff', 1, 2, 6, 6); // vidro
    r(ctx, '#6ad46a', 2, 4, 4, 3); // líquido
  });

  criarTextura(scene, 'item-kit', 10, 10, (ctx) => {
    r(ctx, '#f4f4f8', 0, 2, 10, 8); // caixa branca
    r(ctx, '#c8c8d4', 0, 8, 10, 2);
    r(ctx, '#e05a5a', 4, 3, 2, 6); // cruz vermelha
    r(ctx, '#e05a5a', 2, 5, 6, 2);
    r(ctx, '#c8c8d4', 3, 0, 4, 2); // alça
  });

  // --- Tiles de plataforma (um por tema) ---
  (Object.keys(TEMAS) as NomeTema[]).forEach((tema) => {
    criarTextura(scene, `tile-${tema}`, 16, 16, (ctx) => desenharTile(ctx, tema));
  });

  // --- Plataforma móvel (base metálica, usada em todos os temas) ---
  criarTextura(scene, 'plataforma-movel', 48, 8, (ctx) => {
    r(ctx, '#8a94a8', 0, 0, 48, 8);
    r(ctx, '#c8d0e0', 0, 0, 48, 2);
    r(ctx, '#5a6478', 0, 6, 48, 2);
    for (let x = 4; x < 48; x += 8) r(ctx, '#5a6478', x, 3, 2, 2); // rebites
  });

  // --- Porta de saída (fim de fase) ---
  criarTextura(scene, 'porta-saida', 18, 26, (ctx) => {
    r(ctx, '#8a5a2b', 0, 0, 18, 26); // batente
    r(ctx, '#c8934a', 2, 2, 14, 24); // porta
    r(ctx, '#f4f4f8', 5, 6, 8, 8); // placa
    r(ctx, '#e05a5a', 8, 7, 2, 6); // cruz
    r(ctx, '#e05a5a', 6, 9, 6, 2);
    r(ctx, '#5a3a1b', 13, 15, 2, 3); // maçaneta
  });

  // --- Bandeira de checkpoint ---
  criarTextura(scene, 'checkpoint', 12, 20, (ctx) => {
    r(ctx, '#8a94a8', 1, 0, 2, 20); // mastro
    r(ctx, '#c8c8d4', 3, 1, 8, 6); // bandeira cinza (inativa)
  });
  criarTextura(scene, 'checkpoint-ativo', 12, 20, (ctx) => {
    r(ctx, '#8a94a8', 1, 0, 2, 20);
    r(ctx, '#6ad46a', 3, 1, 8, 6); // bandeira verde (ativa)
    r(ctx, '#fff', 5, 3, 2, 2);
  });

  // --- Partícula verde (efeito de "cura" ao neutralizar inimigos) ---
  criarTextura(scene, 'particula-verde', 4, 4, (ctx) => {
    r(ctx, '#6ad46a', 0, 0, 4, 4);
    r(ctx, '#b0f0a0', 1, 1, 2, 2);
  });

  // --- Pixel branco genérico (usado em barras de UI, fades etc.) ---
  criarTextura(scene, 'pixel', 2, 2, (ctx) => r(ctx, '#ffffff', 0, 0, 2, 2));
}

/**
 * Registra as animações globais (uma única vez, na BootScene).
 */
export function criarAnimacoes(scene: Phaser.Scene): void {
  const anims = scene.anims;
  if (anims.exists('sophia-idle')) return;

  anims.create({
    key: 'sophia-idle',
    frames: [{ key: 'sophia', frame: 0 }, { key: 'sophia', frame: 1 }],
    frameRate: 2,
    repeat: -1
  });
  anims.create({
    key: 'sophia-corre',
    frames: [2, 3, 4, 5].map((f) => ({ key: 'sophia', frame: f })),
    frameRate: 10,
    repeat: -1
  });
  anims.create({ key: 'sophia-sobe', frames: [{ key: 'sophia', frame: 6 }], frameRate: 1 });
  anims.create({ key: 'sophia-cai', frames: [{ key: 'sophia', frame: 7 }], frameRate: 1 });
  anims.create({ key: 'sophia-ataque', frames: [{ key: 'sophia', frame: 8 }], frameRate: 1 });
  anims.create({ key: 'sophia-dano', frames: [{ key: 'sophia', frame: 9 }], frameRate: 1 });
  anims.create({ key: 'sophia-vitoria', frames: [{ key: 'sophia', frame: 10 }], frameRate: 1 });
  anims.create({ key: 'sophia-derrota', frames: [{ key: 'sophia', frame: 11 }], frameRate: 1 });

  // Animações de inimigos (2 quadros de "flap"/movimento cada)
  for (const chave of ['vironte', 'vironte-x', 'bacilo', 'bacilo-duplo', 'bacilo-mini']) {
    anims.create({
      key: `${chave}-anda`,
      frames: [{ key: chave, frame: 0 }, { key: chave, frame: 1 }],
      frameRate: 6,
      repeat: -1
    });
  }
}
