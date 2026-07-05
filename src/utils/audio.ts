// ---------------------------------------------------------------------------
// audio.ts — trilha chiptune e efeitos sonoros gerados via Web Audio API.
// Sem arquivos de áudio: tudo é sintetizado (osciladores quadrados/triângulo),
// no espírito 8-bit pedido pela especificação.
// ---------------------------------------------------------------------------

import type { NomeTema } from './textures';

let ctx: AudioContext | null = null;
let ganhoMestre: GainNode | null = null;

/** Obtém (ou cria) o AudioContext. Precisa de um gesto do usuário para tocar. */
function contexto(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    ganhoMestre = ctx.createGain();
    ganhoMestre.gain.value = 0.12; // volume geral baixo e confortável
    ganhoMestre.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Toca uma nota simples (freq em Hz, duração em segundos). */
function nota(freq: number, dur: number, tipo: OscillatorType = 'square', vol = 1, quando = 0): void {
  const ac = contexto();
  const t = ac.currentTime + quando;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = tipo;
  osc.frequency.value = freq;
  // Envelope curto para som "chiptune" sem cliques
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g);
  g.connect(ganhoMestre!);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Efeitos sonoros do jogo. */
export const Sfx = {
  pulo(): void {
    nota(300, 0.12, 'square', 0.6);
    nota(500, 0.1, 'square', 0.4, 0.05);
  },
  ataque(): void {
    nota(900, 0.06, 'square', 0.5);
    nota(700, 0.05, 'square', 0.3, 0.04);
  },
  dano(): void {
    nota(200, 0.15, 'sawtooth', 0.7);
    nota(120, 0.2, 'sawtooth', 0.5, 0.08);
  },
  inimigoNeutralizado(): void {
    nota(600, 0.08, 'triangle', 0.6);
    nota(900, 0.1, 'triangle', 0.5, 0.06);
  },
  coleta(): void {
    nota(880, 0.07, 'square', 0.5);
    nota(1320, 0.1, 'square', 0.4, 0.06);
  },
  checkpoint(): void {
    nota(523, 0.1, 'triangle', 0.5);
    nota(659, 0.1, 'triangle', 0.5, 0.1);
    nota(784, 0.15, 'triangle', 0.5, 0.2);
  },
  sucesso(): void {
    [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.15, 'square', 0.5, i * 0.11));
  },
  falha(): void {
    [400, 300, 200].forEach((f, i) => nota(f, 0.18, 'sawtooth', 0.5, i * 0.13));
  },
  clique(): void {
    nota(700, 0.05, 'square', 0.4);
  }
};

// ------------------------------ MÚSICA -------------------------------------

// Escalas simples (frequências) para compor loops por tema.
const NOTAS: Record<string, number> = {
  C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392.0, A4: 440.0, B4: 493.9,
  C5: 523.3, D5: 587.3, E5: 659.3, G5: 784.0, A3: 220.0, G3: 196.0, E3: 164.8, F3: 174.6
};

/** Sequências de 16 passos por tema (null = pausa). Sutileza: cada ambiente muda a melodia e o andamento. */
const LOOPS: Record<NomeTema | 'menu', { bpm: number; melodia: (string | null)[]; baixo: (string | null)[] }> = {
  menu: {
    bpm: 100,
    melodia: ['C5', null, 'E5', null, 'G5', null, 'E5', null, 'D5', null, 'C5', null, 'D5', 'E5', 'D5', null],
    baixo: ['C4', null, null, null, 'G3', null, null, null, 'A3', null, null, null, 'G3', null, null, null]
  },
  hospital: {
    bpm: 120,
    melodia: ['E5', null, 'C5', 'E5', null, 'G5', null, null, 'D5', null, 'B4', 'D5', null, 'G4', null, null],
    baixo: ['C4', null, 'C4', null, 'G3', null, 'G3', null, 'A3', null, 'A3', null, 'G3', null, 'G3', null]
  },
  clinica: {
    bpm: 128,
    melodia: ['C5', 'D5', 'E5', null, 'D5', 'C5', 'A4', null, 'B4', 'C5', 'D5', null, 'C5', null, 'G4', null],
    baixo: ['F3', null, 'A3', null, 'C4', null, 'A3', null, 'G3', null, 'B4', null, 'G3', null, null, null]
  },
  floresta: {
    bpm: 112,
    melodia: ['G4', null, 'A4', 'C5', null, 'A4', 'G4', null, 'E4', null, 'G4', 'A4', null, null, 'D5', null],
    baixo: ['E3', null, null, 'E3', 'A3', null, null, 'A3', 'C4', null, null, 'C4', 'G3', null, null, null]
  },
  casas: {
    bpm: 140,
    melodia: ['A4', 'C5', 'E5', 'C5', 'A4', null, 'E5', null, 'G4', 'B4', 'D5', 'B4', 'G4', null, 'D5', null],
    baixo: ['A3', null, 'A3', null, 'E3', null, 'E3', null, 'G3', null, 'G3', null, 'D4', null, null, null]
  }
};

let timerMusica: number | null = null;
let passo = 0;

/** Inicia o loop de música do tema indicado (para o anterior, se houver). */
export function tocarMusica(tema: NomeTema | 'menu'): void {
  pararMusica();
  const loop = LOOPS[tema];
  const intervalo = (60 / loop.bpm / 2) * 1000; // colcheias
  passo = 0;
  timerMusica = window.setInterval(() => {
    const m = loop.melodia[passo % 16];
    const b = loop.baixo[passo % 16];
    if (m) nota(NOTAS[m], 0.14, 'square', 0.35);
    if (b) nota(NOTAS[b], 0.22, 'triangle', 0.5);
    passo++;
  }, intervalo);
}

/** Para a música atual. */
export function pararMusica(): void {
  if (timerMusica !== null) {
    clearInterval(timerMusica);
    timerMusica = null;
  }
}
