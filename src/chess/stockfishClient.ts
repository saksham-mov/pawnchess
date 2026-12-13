import { parseBestMoveLine, parseUciInfoLine } from './stockfishParser';
import type { StockfishLine } from './types';

type AnalysisCallback = (lines: StockfishLine[], ready: boolean) => void;

class StockfishEngineClient {
  private worker: Worker | null = null;
  private ready = false;
  private initPromise: Promise<void> | null = null;
  private activeJobId = 0;
  private currentFen = '';
  private linesByPv = new Map<number, StockfishLine>();
  private onAnalysisUpdate: AnalysisCallback | null = null;
  private bestMoveResolver: ((uci: string | null) => void) | null = null;
  private bestMoveTimer: ReturnType<typeof setTimeout> | null = null;

  private ensureWorker(): Promise<void> {
    if (this.ready && this.worker) return Promise.resolve();
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<void>((resolve, reject) => {
      if (typeof Worker === 'undefined') {
        reject(new Error('Web Workers are not supported in this browser.'));
        return;
      }

      const startWorker = (scriptUrl: string, allowFallback: boolean) => {
        try {
          const worker = new Worker(scriptUrl);
          let settled = false;

          const fallbackOrReject = () => {
            if (settled) return;
            worker.terminate();
            if (allowFallback) {
              startWorker('/stockfish/stockfish.js', false);
            } else {
              settled = true;
              this.initPromise = null;
              reject(new Error('Failed to initialize Stockfish engine worker.'));
            }
          };

          const bootTimer = setTimeout(() => {
            if (!settled) fallbackOrReject();
          }, 6000);

          worker.onerror = () => {
            clearTimeout(bootTimer);
            fallbackOrReject();
          };

          worker.onmessage = (event: MessageEvent<string>) => {
            const msg = typeof event.data === 'string' ? event.data : String(event.data ?? '');
            if (msg.includes('uciok')) {
              worker.postMessage('isready');
              return;
            }
            if (msg.includes('readyok')) {
              if (!settled) {
                settled = true;
                clearTimeout(bootTimer);
                this.worker = worker;
                this.ready = true;
                resolve();
                return;
              }
            }
            this.handleMessage(msg);
          };

          worker.postMessage('uci');
        } catch {
          if (allowFallback) {
            startWorker('/stockfish/stockfish.js', false);
          } else {
            this.initPromise = null;
            reject(new Error('Could not create Stockfish worker.'));
          }
        }
      };

      // Try single-threaded WASM build first, fallback to asm.js build seamlessly
      startWorker('/stockfish/stockfish.wasm.js', true);
    });

    return this.initPromise;
  }

  private handleMessage(msg: string) {
    const lines = msg.split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      if (line.startsWith('info ') && this.onAnalysisUpdate && this.currentFen) {
        const parsed = parseUciInfoLine(line, this.currentFen);
        if (parsed) {
          this.linesByPv.set(parsed.multipv, parsed);
          const sorted = Array.from(this.linesByPv.values()).sort((a, b) => a.multipv - b.multipv);
          this.onAnalysisUpdate(sorted, true);
        }
      } else if (line.startsWith('bestmove ')) {
        const bestMove = parseBestMoveLine(line);
        if (this.bestMoveResolver) {
          const resolver = this.bestMoveResolver;
          this.bestMoveResolver = null;
          if (this.bestMoveTimer) {
            clearTimeout(this.bestMoveTimer);
            this.bestMoveTimer = null;
          }
          resolver(bestMove);
        }
      }
    }
  }

  public stopSearch() {
    const shouldSendStop = Boolean(this.bestMoveResolver || this.onAnalysisUpdate);
    this.activeJobId += 1;
    this.onAnalysisUpdate = null;
    if (this.bestMoveTimer) {
      clearTimeout(this.bestMoveTimer);
      this.bestMoveTimer = null;
    }
    if (this.bestMoveResolver) {
      const resolver = this.bestMoveResolver;
      this.bestMoveResolver = null;
      resolver(null);
    }
    if (shouldSendStop && this.worker && this.ready) {
      this.worker.postMessage('stop');
    }
  }

  public async analyzePosition(
    fen: string,
    options: { depth?: number; multiPv?: number; onUpdate: AnalysisCallback },
  ): Promise<void> {
    const jobId = ++this.activeJobId;
    this.onAnalysisUpdate = null;
    if (this.worker && this.ready) {
      this.worker.postMessage('stop');
    }

    await this.ensureWorker();
    if (jobId !== this.activeJobId || !this.worker) return;

    this.currentFen = fen;
    this.linesByPv.clear();
    this.onAnalysisUpdate = options.onUpdate;

    const multiPv = options.multiPv ?? 3;
    const depth = options.depth ?? 15;

    this.worker.postMessage(`setoption name Skill Level value 20`);
    this.worker.postMessage(`setoption name MultiPV value ${multiPv}`);
    this.worker.postMessage(`position fen ${fen}`);
    this.worker.postMessage(`go depth ${depth}`);
  }

  public async getBestBotMove(
    fen: string,
    skillLevel: number,
    depth: number,
    moveTimeMs: number,
  ): Promise<string | null> {
    const jobId = ++this.activeJobId;
    this.stopSearch();
    this.activeJobId = jobId;

    await this.ensureWorker();
    if (jobId !== this.activeJobId || !this.worker) return null;

    return new Promise<string | null>((resolve) => {
      if (!this.worker || jobId !== this.activeJobId) {
        resolve(null);
        return;
      }

      this.currentFen = fen;
      this.bestMoveResolver = resolve;

      this.bestMoveTimer = setTimeout(() => {
        if (this.bestMoveResolver) {
          this.worker?.postMessage('stop');
        }
      }, moveTimeMs + 2500);

      const clampedSkill = Math.max(0, Math.min(20, Math.round(skillLevel)));
      this.worker.postMessage(`setoption name MultiPV value 1`);
      this.worker.postMessage(`setoption name Skill Level value ${clampedSkill}`);
      this.worker.postMessage(`position fen ${fen}`);
      this.worker.postMessage(`go depth ${depth} movetime ${moveTimeMs}`);
    });
  }

  public async evaluatePositionQuick(
    fen: string,
    depth = 9,
  ): Promise<{
    scoreCp: number | null;
    mate: number | null;
    bestMoveUci: string;
    sanLine: string[];
  } | null> {
    const jobId = ++this.activeJobId;
    this.stopSearch();
    this.activeJobId = jobId;

    await this.ensureWorker();
    if (jobId !== this.activeJobId || !this.worker) return null;

    return new Promise((resolve) => {
      if (!this.worker || jobId !== this.activeJobId) {
        resolve(null);
        return;
      }

      this.currentFen = fen;
      this.linesByPv.clear();
      let latestLine: StockfishLine | null = null;
      this.onAnalysisUpdate = (lines) => {
        if (lines[0]) latestLine = lines[0];
      };

      this.bestMoveResolver = (bestMove) => {
        this.onAnalysisUpdate = null;
        if (jobId !== this.activeJobId) {
          resolve(null);
          return;
        }
        resolve({
          scoreCp: latestLine?.scoreCp ?? 0,
          mate: latestLine?.mate ?? null,
          bestMoveUci: bestMove || latestLine?.bestMoveUci || '',
          sanLine: latestLine?.sanLine ?? [],
        });
      };

      this.bestMoveTimer = setTimeout(() => {
        if (this.bestMoveResolver) {
          this.worker?.postMessage('stop');
        }
      }, 2200);

      this.worker.postMessage('setoption name Skill Level value 20');
      this.worker.postMessage('setoption name MultiPV value 1');
      this.worker.postMessage(`position fen ${fen}`);
      this.worker.postMessage(`go depth ${Math.max(1, Math.min(14, depth))} movetime 900`);
    });
  }
}

export const stockfishClient = new StockfishEngineClient();

