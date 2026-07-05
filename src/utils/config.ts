// ---------------------------------------------------------------------------
// config.ts — constantes globais do jogo e persistência de progresso.
// ---------------------------------------------------------------------------

/** Resolução base em pixels (escalada via Phaser.Scale.FIT). */
export const LARGURA_JOGO = 320;
export const ALTURA_JOGO = 180;

/** Gravidade padrão do mundo (Arcade Physics). */
export const GRAVIDADE_Y = 800;

/** Total de fases do jogo. */
export const TOTAL_FASES = 10;

/** Segmentos máximos da barra de "Nível de Imunidade". */
export const IMUNIDADE_MAXIMA = 4;

/** Upgrade opcional: pulo duplo (desativado por padrão, conforme especificação). */
export const PULO_DUPLO_ATIVADO = false;

/** Chave usada no localStorage para salvar o progresso. */
const CHAVE_SAVE = 'sophia-adventure-save-v1';

/** Estrutura do progresso salvo entre sessões. */
export interface Progresso {
  /** Maior fase desbloqueada (1 = só a primeira). */
  faseDesbloqueada: number;
  /** Total de vacinas coletadas (moeda para desbloqueios futuros). */
  vacinas: number;
}

/** Carrega o progresso do localStorage (ou o padrão, se não existir). */
export function carregarProgresso(): Progresso {
  try {
    const bruto = localStorage.getItem(CHAVE_SAVE);
    if (bruto) {
      const dados = JSON.parse(bruto) as Progresso;
      return {
        faseDesbloqueada: Math.min(Math.max(1, dados.faseDesbloqueada | 0), TOTAL_FASES),
        vacinas: Math.max(0, dados.vacinas | 0)
      };
    }
  } catch {
    // Save corrompido: ignora e recomeça do padrão.
  }
  return { faseDesbloqueada: 1, vacinas: 0 };
}

/** Salva o progresso no localStorage. */
export function salvarProgresso(p: Progresso): void {
  try {
    localStorage.setItem(CHAVE_SAVE, JSON.stringify(p));
  } catch {
    // localStorage indisponível (ex.: modo privado): jogo continua sem salvar.
  }
}

/** Apaga o progresso salvo (usado pelo botão "Apagar progresso" no menu). */
export function apagarProgresso(): void {
  try {
    localStorage.removeItem(CHAVE_SAVE);
  } catch {
    /* sem efeito */
  }
}

/** Dados que trafegam entre a fase e a sequência de minigames. */
export interface DadosMinigame {
  fase: number;
  imunidade: number;
  vacinasColetadas: number;
  /** Resultados acumulados da sequência (preenchidos por cada minigame). */
  resultados: ResultadoMinigame[];
}

export interface ResultadoMinigame {
  nome: string;
  sucesso: boolean;
  detalhe: string;
}
