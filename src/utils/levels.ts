// ---------------------------------------------------------------------------
// levels.ts — definição data-driven das 10 fases.
// Cada fase é descrita por dados (chão, plataformas, móveis, inimigos, itens),
// e a BasePhaseScene monta o mundo a partir daqui. Coordenadas em pixels;
// resolução base 320x180, chão padrão no topo y=164.
// ---------------------------------------------------------------------------

import type { NomeTema } from './textures';

export interface Ret { x: number; y: number; w: number; h: number; }
export interface PlatMovel {
  x: number; y: number; w: number;
  eixo: 'h' | 'v';
  alcance: number;      // distância total percorrida (px)
  velocidade: number;   // px/s
  tipo: 'elevador' | 'maca' | 'esteira' | 'tronco' | 'flutuante';
}
export type TipoInimigo = 'vironte' | 'vironte-x' | 'bacilo' | 'bacilo-duplo';
export interface SpawnInimigo { tipo: TipoInimigo; x: number; y: number; }
export interface Ponto { x: number; y: number; }

export interface LevelData {
  tema: NomeTema;
  largura: number;
  chao: Ret[];          // sólidos (colisão por todos os lados)
  plataformas: Ret[];   // flutuantes ("one-way": atravessáveis por baixo)
  moveis: PlatMovel[];
  inimigos: SpawnInimigo[];
  vacinas: Ponto[];
  kits: Ponto[];
  checkpoint: Ponto;
  saida: Ponto;
  inicio: Ponto;
  /** Floresta: renderiza água nos buracos (visual; cair continua sendo perigo). */
  agua?: boolean;
}

// ------------------------------ HELPERS ------------------------------------

/** Chão sólido: posição/largura em TILES de 16px, topo em y=164. */
const ch = (tx: number, tw: number): Ret => ({ x: tx * 16, y: 164, w: tw * 16, h: 16 });

/** Chão sólido elevado (casas/telhados): topo em y arbitrário, desce até o fim da tela. */
const bloco = (tx: number, ty: number, tw: number): Ret => ({ x: tx * 16, y: ty, w: tw * 16, h: 180 - ty });

/** Plataforma flutuante one-way (x/w em tiles, y em px). */
const pl = (tx: number, y: number, tw: number): Ret => ({ x: tx * 16, y, w: tw * 16, h: 8 });

/** Rampa de telhado: sequência de degraus de 16px de largura subindo/descendo 8px. */
function rampa(tx: number, yBase: number, degraus: number, dir: 1 | -1): Ret[] {
  const out: Ret[] = [];
  for (let i = 0; i < degraus; i++) {
    const y = yBase - (dir === 1 ? i : degraus - 1 - i) * 8;
    out.push(bloco(tx + i, y, 1));
  }
  return out;
}

/** Linha horizontal de vacinas coletáveis. */
function vacinas(x: number, y: number, n: number, esp = 16): Ponto[] {
  return Array.from({ length: n }, (_, i) => ({ x: x + i * esp, y }));
}

// ------------------------------ AS 10 FASES --------------------------------

export const FASES: LevelData[] = [
  // ==================== FASE 1 — HOSPITAL (tutorial) ====================
  {
    tema: 'hospital',
    largura: 1280,
    chao: [ch(0, 20), ch(23, 17), ch(43, 15), ch(61, 19)],
    plataformas: [pl(10, 128, 4), pl(28, 124, 3), pl(48, 120, 3), pl(52, 88, 3)],
    moveis: [
      // Maca deslizante cobrindo o primeiro buraco
      { x: 344, y: 148, w: 44, eixo: 'h', alcance: 36, velocidade: 35, tipo: 'maca' },
      // Elevador levando à plataforma alta com vacinas
      { x: 830, y: 140, w: 44, eixo: 'v', alcance: 64, velocidade: 28, tipo: 'elevador' }
    ],
    inimigos: [
      { tipo: 'vironte', x: 260, y: 100 },
      { tipo: 'vironte', x: 560, y: 90 },
      { tipo: 'vironte', x: 1000, y: 105 }
    ],
    vacinas: [...vacinas(160, 112, 4), ...vacinas(448, 108, 3), ...vacinas(830, 60, 3, 14), ...vacinas(1080, 140, 4)],
    kits: [{ x: 700, y: 150 }],
    checkpoint: { x: 640, y: 154 },
    saida: { x: 1244, y: 151 },
    inicio: { x: 30, y: 140 }
  },

  // ==================== FASE 2 — HOSPITAL ====================
  {
    tema: 'hospital',
    largura: 1440,
    chao: [ch(0, 16), ch(20, 14), ch(38, 16), ch(58, 12), ch(74, 16)],
    plataformas: [pl(8, 128, 3), pl(24, 120, 3), pl(30, 92, 3), pl(46, 124, 4), pl(64, 116, 3), pl(80, 100, 3)],
    moveis: [
      { x: 296, y: 146, w: 44, eixo: 'h', alcance: 40, velocidade: 40, tipo: 'maca' },
      { x: 900, y: 138, w: 44, eixo: 'v', alcance: 70, velocidade: 32, tipo: 'elevador' },
      { x: 1140, y: 150, w: 44, eixo: 'h', alcance: 48, velocidade: 45, tipo: 'maca' }
    ],
    inimigos: [
      { tipo: 'vironte', x: 300, y: 95 },
      { tipo: 'bacilo', x: 420, y: 150 },
      { tipo: 'bacilo', x: 700, y: 150 },
      { tipo: 'vironte', x: 860, y: 85 },
      { tipo: 'bacilo', x: 1250, y: 150 }
    ],
    vacinas: [...vacinas(140, 112, 4), ...vacinas(490, 78, 3), ...vacinas(770, 108, 3), ...vacinas(1290, 84, 3)],
    kits: [{ x: 620, y: 150 }],
    checkpoint: { x: 704, y: 154 },
    saida: { x: 1404, y: 151 },
    inicio: { x: 30, y: 140 }
  },

  // ==================== FASE 3 — HOSPITAL ====================
  {
    tema: 'hospital',
    largura: 1600,
    chao: [ch(0, 14), ch(18, 12), ch(34, 10), ch(48, 14), ch(66, 10), ch(80, 20)],
    plataformas: [
      pl(6, 124, 3), pl(20, 116, 3), pl(26, 84, 3), pl(38, 120, 3),
      pl(52, 108, 4), pl(56, 72, 3), pl(70, 116, 3), pl(86, 124, 4), pl(92, 92, 3)
    ],
    moveis: [
      { x: 232, y: 148, w: 44, eixo: 'h', alcance: 40, velocidade: 45, tipo: 'maca' },
      { x: 500, y: 140, w: 44, eixo: 'v', alcance: 76, velocidade: 34, tipo: 'elevador' },
      { x: 1090, y: 150, w: 44, eixo: 'h', alcance: 52, velocidade: 50, tipo: 'maca' },
      { x: 1260, y: 136, w: 44, eixo: 'v', alcance: 64, velocidade: 36, tipo: 'elevador' }
    ],
    inimigos: [
      { tipo: 'vironte', x: 240, y: 90 },
      { tipo: 'bacilo', x: 340, y: 150 },
      { tipo: 'vironte', x: 620, y: 80 },
      { tipo: 'bacilo', x: 850, y: 150 },
      { tipo: 'bacilo', x: 900, y: 100 },
      { tipo: 'vironte', x: 1150, y: 95 },
      { tipo: 'bacilo', x: 1420, y: 150 }
    ],
    vacinas: [...vacinas(330, 100, 3), ...vacinas(430, 60, 3), ...vacinas(910, 56, 3), ...vacinas(1180, 120, 4), ...vacinas(1480, 76, 3)],
    kits: [{ x: 790, y: 150 }],
    checkpoint: { x: 800, y: 154 },
    saida: { x: 1564, y: 151 },
    inicio: { x: 30, y: 140 }
  },

  // ==================== FASE 4 — CLÍNICA ====================
  {
    tema: 'clinica',
    largura: 1600,
    chao: [ch(0, 14), ch(18, 12), ch(35, 12), ch(52, 12), ch(70, 12), ch(86, 14)],
    plataformas: [
      pl(7, 120, 3), pl(21, 112, 3), pl(27, 80, 3), pl(40, 116, 4),
      pl(56, 104, 3), pl(74, 120, 3), pl(78, 88, 3), pl(90, 108, 4)
    ],
    moveis: [
      // Esteiras de exame: plataformas horizontais móveis, marca da clínica
      { x: 240, y: 144, w: 44, eixo: 'h', alcance: 48, velocidade: 50, tipo: 'esteira' },
      { x: 512, y: 140, w: 44, eixo: 'h', alcance: 56, velocidade: 55, tipo: 'esteira' },
      { x: 800, y: 136, w: 44, eixo: 'h', alcance: 64, velocidade: 55, tipo: 'esteira' },
      { x: 1130, y: 148, w: 44, eixo: 'h', alcance: 60, velocidade: 60, tipo: 'esteira' }
    ],
    inimigos: [
      { tipo: 'bacilo', x: 200, y: 150 },
      { tipo: 'vironte', x: 400, y: 90 },
      { tipo: 'bacilo', x: 640, y: 150 },
      { tipo: 'vironte', x: 890, y: 85 },
      { tipo: 'bacilo', x: 1000, y: 150 },
      { tipo: 'vironte', x: 1300, y: 100 },
      { tipo: 'bacilo', x: 1460, y: 150 }
    ],
    vacinas: [...vacinas(340, 96, 3), ...vacinas(450, 64, 3), ...vacinas(920, 88, 4), ...vacinas(1270, 72, 3), ...vacinas(1500, 140, 3)],
    kits: [{ x: 860, y: 150 }],
    checkpoint: { x: 880, y: 154 },
    saida: { x: 1564, y: 151 },
    inicio: { x: 30, y: 140 }
  },

  // ==================== FASE 5 — CLÍNICA (introduz Vironte-X) ====================
  {
    tema: 'clinica',
    largura: 1760,
    chao: [ch(0, 13), ch(17, 11), ch(32, 11), ch(48, 12), ch(65, 11), ch(81, 10), ch(95, 15)],
    plataformas: [
      pl(6, 120, 3), pl(19, 108, 3), pl(25, 76, 3), pl(37, 112, 3),
      pl(52, 100, 4), pl(58, 68, 3), pl(69, 112, 3), pl(85, 104, 3), pl(99, 120, 4), pl(104, 84, 3)
    ],
    moveis: [
      { x: 222, y: 146, w: 44, eixo: 'h', alcance: 50, velocidade: 55, tipo: 'esteira' },
      { x: 700, y: 142, w: 44, eixo: 'h', alcance: 62, velocidade: 60, tipo: 'esteira' },
      { x: 1060, y: 140, w: 44, eixo: 'h', alcance: 56, velocidade: 65, tipo: 'esteira' },
      { x: 1380, y: 136, w: 44, eixo: 'v', alcance: 66, velocidade: 40, tipo: 'elevador' }
    ],
    inimigos: [
      { tipo: 'vironte-x', x: 280, y: 95 },
      { tipo: 'bacilo', x: 380, y: 150 },
      { tipo: 'vironte', x: 560, y: 85 },
      { tipo: 'bacilo', x: 840, y: 150 },
      { tipo: 'vironte-x', x: 980, y: 90 },
      { tipo: 'bacilo', x: 1200, y: 150 },
      { tipo: 'vironte', x: 1420, y: 100 },
      { tipo: 'bacilo', x: 1600, y: 150 }
    ],
    vacinas: [...vacinas(310, 92, 3), ...vacinas(420, 60, 3), ...vacinas(880, 84, 3), ...vacinas(960, 52, 3), ...vacinas(1450, 100, 4), ...vacinas(1680, 68, 3)],
    kits: [{ x: 1030, y: 150 }],
    checkpoint: { x: 960, y: 154 },
    saida: { x: 1724, y: 151 },
    inicio: { x: 30, y: 140 }
  },

  // ==================== FASE 6 — CLÍNICA (introduz Bacilo Duplo) ====================
  {
    tema: 'clinica',
    largura: 1920,
    chao: [ch(0, 12), ch(16, 11), ch(31, 10), ch(45, 12), ch(61, 10), ch(75, 11), ch(90, 10), ch(104, 16)],
    plataformas: [
      pl(5, 120, 3), pl(18, 108, 3), pl(24, 76, 3), pl(34, 112, 4),
      pl(48, 100, 3), pl(54, 68, 3), pl(64, 108, 3), pl(78, 100, 4),
      pl(93, 112, 3), pl(108, 116, 4), pl(113, 80, 3)
    ],
    moveis: [
      { x: 204, y: 146, w: 44, eixo: 'h', alcance: 52, velocidade: 60, tipo: 'esteira' },
      { x: 656, y: 142, w: 44, eixo: 'h', alcance: 56, velocidade: 60, tipo: 'esteira' },
      { x: 980, y: 138, w: 44, eixo: 'h', alcance: 60, velocidade: 65, tipo: 'esteira' },
      { x: 1300, y: 134, w: 44, eixo: 'v', alcance: 70, velocidade: 42, tipo: 'elevador' },
      { x: 1560, y: 144, w: 44, eixo: 'h', alcance: 64, velocidade: 70, tipo: 'esteira' }
    ],
    inimigos: [
      { tipo: 'bacilo-duplo', x: 240, y: 148 },
      { tipo: 'vironte', x: 420, y: 90 },
      { tipo: 'bacilo', x: 560, y: 150 },
      { tipo: 'vironte-x', x: 760, y: 85 },
      { tipo: 'bacilo-duplo', x: 920, y: 148 },
      { tipo: 'vironte', x: 1150, y: 95 },
      { tipo: 'bacilo', x: 1380, y: 150 },
      { tipo: 'vironte-x', x: 1550, y: 90 },
      { tipo: 'bacilo', x: 1760, y: 150 }
    ],
    vacinas: [...vacinas(300, 92, 3), ...vacinas(390, 60, 3), ...vacinas(800, 84, 4), ...vacinas(890, 52, 3), ...vacinas(1270, 96, 3), ...vacinas(1830, 64, 3)],
    kits: [{ x: 1100, y: 150 }],
    checkpoint: { x: 1040, y: 154 },
    saida: { x: 1884, y: 151 },
    inicio: { x: 30, y: 140 }
  },

  // ==================== FASE 7 — FLORESTA (atendimento rural) ====================
  {
    tema: 'floresta',
    largura: 1920,
    agua: true,
    chao: [ch(0, 12), ch(20, 10), ch(38, 8), ch(54, 10), ch(72, 8), ch(88, 8), ch(102, 18)],
    plataformas: [
      // Pedras e plataformas flutuantes sobre o rio
      pl(13, 140, 2), pl(16, 124, 2), pl(31, 136, 2), pl(34, 116, 2),
      pl(47, 132, 2), pl(50, 108, 2), pl(65, 136, 3), pl(81, 128, 2),
      pl(84, 104, 2), pl(96, 132, 3), pl(106, 108, 3), pl(112, 76, 3)
    ],
    moveis: [
      // Troncos rolantes atravessando trechos de rio
      { x: 300, y: 150, w: 44, eixo: 'h', alcance: 56, velocidade: 55, tipo: 'tronco' },
      { x: 900, y: 148, w: 44, eixo: 'h', alcance: 60, velocidade: 60, tipo: 'tronco' },
      { x: 1230, y: 146, w: 44, eixo: 'h', alcance: 64, velocidade: 60, tipo: 'tronco' },
      { x: 1480, y: 130, w: 44, eixo: 'v', alcance: 56, velocidade: 40, tipo: 'flutuante' }
    ],
    inimigos: [
      { tipo: 'vironte', x: 260, y: 90 },
      { tipo: 'bacilo', x: 380, y: 150 },
      { tipo: 'vironte-x', x: 640, y: 85 },
      { tipo: 'bacilo-duplo', x: 700, y: 148 },
      { tipo: 'vironte', x: 1000, y: 95 },
      { tipo: 'bacilo', x: 1200, y: 150 },
      { tipo: 'vironte-x', x: 1400, y: 88 },
      { tipo: 'bacilo', x: 1700, y: 150 }
    ],
    vacinas: [...vacinas(230, 108, 3), ...vacinas(540, 92, 3), ...vacinas(810, 88, 3), ...vacinas(1360, 60, 3), ...vacinas(1740, 116, 4)],
    kits: [{ x: 940, y: 150 }],
    checkpoint: { x: 928, y: 154 },
    saida: { x: 1884, y: 151 },
    inicio: { x: 30, y: 140 }
  },

  // ==================== FASE 8 — FLORESTA ====================
  {
    tema: 'floresta',
    largura: 2080,
    agua: true,
    chao: [ch(0, 10), ch(16, 8), ch(30, 8), ch(46, 9), ch(62, 7), ch(76, 8), ch(90, 8), ch(104, 8), ch(118, 12)],
    plataformas: [
      pl(11, 136, 2), pl(13, 112, 2), pl(25, 132, 2), pl(28, 108, 2),
      pl(40, 128, 2), pl(43, 100, 2), pl(57, 132, 2), pl(70, 128, 2),
      pl(73, 100, 2), pl(85, 124, 2), pl(99, 128, 2), pl(101, 100, 2),
      pl(113, 124, 2), pl(122, 104, 3), pl(127, 72, 3)
    ],
    moveis: [
      { x: 400, y: 148, w: 44, eixo: 'h', alcance: 60, velocidade: 65, tipo: 'tronco' },
      { x: 770, y: 144, w: 44, eixo: 'h', alcance: 66, velocidade: 65, tipo: 'tronco' },
      { x: 1100, y: 140, w: 44, eixo: 'v', alcance: 60, velocidade: 45, tipo: 'flutuante' },
      { x: 1420, y: 146, w: 44, eixo: 'h', alcance: 70, velocidade: 70, tipo: 'tronco' },
      { x: 1750, y: 138, w: 44, eixo: 'v', alcance: 64, velocidade: 48, tipo: 'flutuante' }
    ],
    inimigos: [
      { tipo: 'vironte-x', x: 220, y: 90 },
      { tipo: 'bacilo-duplo', x: 330, y: 148 },
      { tipo: 'vironte', x: 540, y: 85 },
      { tipo: 'bacilo', x: 620, y: 150 },
      { tipo: 'vironte-x', x: 880, y: 92 },
      { tipo: 'bacilo-duplo', x: 1050, y: 148 },
      { tipo: 'vironte', x: 1250, y: 88 },
      { tipo: 'bacilo', x: 1500, y: 150 },
      { tipo: 'vironte-x', x: 1680, y: 95 },
      { tipo: 'bacilo-duplo', x: 1900, y: 148 }
    ],
    vacinas: [...vacinas(190, 96, 3), ...vacinas(450, 84, 3), ...vacinas(700, 84, 3), ...vacinas(1180, 88, 3), ...vacinas(1630, 56, 3), ...vacinas(1960, 112, 4)],
    kits: [{ x: 1010, y: 150 }],
    checkpoint: { x: 1024, y: 154 },
    saida: { x: 2044, y: 151 },
    inicio: { x: 30, y: 140 }
  },

  // ==================== FASE 9 — CASAS (atendimento domiciliar) ====================
  {
    tema: 'casas',
    largura: 2240,
    chao: [
      ch(0, 12), ch(16, 10),
      // Casa 1: telhado inclinado sobe/desce
      ...rampa(30, 156, 6, 1), bloco(36, 116, 4), ...rampa(40, 156, 6, -1),
      ch(50, 8),
      // Casa 2
      ...rampa(62, 156, 8, 1), bloco(70, 100, 5), ...rampa(75, 156, 8, -1),
      ch(87, 8),
      // Casa 3 (mais alta)
      ...rampa(99, 156, 8, 1), bloco(107, 100, 6), ...rampa(113, 156, 8, -1),
      ch(125, 15)
    ],
    plataformas: [
      pl(20, 120, 3), pl(37, 84, 2), pl(56, 128, 3), pl(71, 68, 3),
      pl(92, 120, 3), pl(108, 68, 4), pl(128, 112, 3), pl(133, 80, 3)
    ],
    moveis: [
      { x: 440, y: 132, w: 44, eixo: 'v', alcance: 56, velocidade: 45, tipo: 'elevador' },
      { x: 1440, y: 140, w: 44, eixo: 'h', alcance: 60, velocidade: 65, tipo: 'maca' },
      { x: 1880, y: 134, w: 44, eixo: 'v', alcance: 60, velocidade: 50, tipo: 'elevador' }
    ],
    inimigos: [
      { tipo: 'bacilo', x: 300, y: 150 },
      { tipo: 'vironte-x', x: 480, y: 85 },
      { tipo: 'bacilo-duplo', x: 620, y: 100 },
      { tipo: 'vironte', x: 800, y: 80 },
      { tipo: 'bacilo', x: 1180, y: 84 },
      { tipo: 'vironte-x', x: 1350, y: 90 },
      { tipo: 'bacilo-duplo', x: 1550, y: 148 },
      { tipo: 'vironte', x: 1780, y: 85 },
      { tipo: 'bacilo', x: 2080, y: 150 }
    ],
    vacinas: [...vacinas(340, 104, 3), ...vacinas(600, 96, 3), ...vacinas(1140, 52, 4), ...vacinas(1500, 108, 3), ...vacinas(2140, 96, 3)],
    kits: [{ x: 1420, y: 150 }],
    checkpoint: { x: 1440, y: 154 },
    saida: { x: 2204, y: 151 },
    inicio: { x: 30, y: 140 }
  },

  // ==================== FASE 10 — CASAS (clímax) ====================
  {
    tema: 'casas',
    largura: 2400,
    chao: [
      ch(0, 10), ch(14, 8),
      ...rampa(26, 156, 7, 1), bloco(33, 108, 4), ...rampa(37, 156, 7, -1),
      ch(48, 6),
      ...rampa(58, 156, 8, 1), bloco(66, 100, 4), ...rampa(70, 156, 8, -1),
      ch(82, 6),
      ...rampa(92, 156, 9, 1), bloco(101, 92, 5), ...rampa(106, 156, 9, -1),
      ch(119, 6), ch(129, 21)
    ],
    plataformas: [
      pl(18, 116, 2), pl(34, 76, 2), pl(52, 124, 3), pl(67, 68, 2),
      pl(86, 116, 3), pl(102, 60, 3), pl(122, 112, 3), pl(133, 116, 3),
      pl(138, 84, 3), pl(143, 56, 3)
    ],
    moveis: [
      { x: 384, y: 136, w: 44, eixo: 'v', alcance: 60, velocidade: 50, tipo: 'elevador' },
      { x: 850, y: 140, w: 44, eixo: 'h', alcance: 64, velocidade: 70, tipo: 'esteira' },
      { x: 1290, y: 132, w: 44, eixo: 'v', alcance: 64, velocidade: 52, tipo: 'elevador' },
      { x: 1700, y: 138, w: 44, eixo: 'h', alcance: 70, velocidade: 75, tipo: 'maca' },
      { x: 2000, y: 130, w: 44, eixo: 'v', alcance: 66, velocidade: 55, tipo: 'elevador' }
    ],
    inimigos: [
      { tipo: 'vironte-x', x: 220, y: 88 },
      { tipo: 'bacilo-duplo', x: 340, y: 148 },
      { tipo: 'vironte', x: 520, y: 80 },
      { tipo: 'bacilo', x: 640, y: 96 },
      { tipo: 'vironte-x', x: 800, y: 85 },
      { tipo: 'bacilo-duplo', x: 980, y: 148 },
      { tipo: 'vironte', x: 1150, y: 78 },
      { tipo: 'bacilo', x: 1350, y: 88 },
      { tipo: 'vironte-x', x: 1520, y: 90 },
      { tipo: 'bacilo-duplo', x: 1720, y: 148 },
      { tipo: 'vironte-x', x: 1950, y: 82 },
      { tipo: 'bacilo', x: 2150, y: 150 }
    ],
    vacinas: [...vacinas(300, 100, 3), ...vacinas(560, 92, 3), ...vacinas(1080, 44, 4), ...vacinas(1420, 100, 3), ...vacinas(1900, 96, 3), ...vacinas(2310, 40, 3)],
    kits: [{ x: 1250, y: 150 }, { x: 1980, y: 150 }],
    checkpoint: { x: 1310, y: 154 },
    saida: { x: 2364, y: 151 },
    inicio: { x: 30, y: 140 }
  }
];
