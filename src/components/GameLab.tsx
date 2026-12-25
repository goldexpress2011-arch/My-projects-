import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { createRunnerState, requestJump, stepRunner, type RunnerState } from '../lib/gamePhysics';

const BEST_KEY = 'solaris_runner_best_v1';

function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function GameLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<RunnerState>(createRunnerState(0));
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const [hud, setHud] = useState({ status: 'ready' as RunnerState['status'], score: 0, best: 0 });

  useEffect(() => {
    const best = loadBestScore();
    stateRef.current = createRunnerState(best);
    setHud({ status: 'ready', score: 0, best });
  }, []);

  const drawFrame = useCallback((s: RunnerState) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = s.width;
    const h = s.height;

    // Sky twilight gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#090D16');
    sky.addColorStop(0.7, '#111827');
    sky.addColorStop(1, '#1E293B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle parallax monolith silhouettes
    const parallax = (s.distance * 0.14) % 240;
    ctx.fillStyle = '#182235';
    for (let x = -parallax; x < w + 240; x += 240) {
      ctx.fillRect(x + 28, s.groundY - 120, 38, 120);
      ctx.fillRect(x + 120, s.groundY - 78, 52, 78);
      ctx.fillRect(x + 190, s.groundY - 148, 28, 148);
    }

    // Distant warm sun disc
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.beginPath();
    ctx.arc(w - 130, 82, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(w - 130, 82, 16, 0, Math.PI * 2);
    ctx.fill();

    // Ground plane
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, s.groundY, w, h - s.groundY);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, s.groundY);
    ctx.lineTo(w, s.groundY);
    ctx.stroke();

    // Moving surface ticks for crisp speed perception
    const tickOffset = s.distance % 48;
    ctx.fillStyle = '#334155';
    for (let tx = -tickOffset; tx < w; tx += 48) {
      ctx.fillRect(tx, s.groundY + 12, 18, 2);
    }

    // Obstacles
    for (const obs of s.obstacles) {
      if (obs.kind === 'beacon') {
        ctx.fillStyle = '#D97706';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(obs.x + 5, obs.y + 6, obs.w - 10, 8);
      } else {
        ctx.fillStyle = '#64748B';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(obs.x, obs.y, obs.w, 4);
      }
    }

    // Player character (stylized explorer silhouette + subtle scarf trail)
    const p = s.player;
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(p.x - 10, p.y + 8, 10, 5);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(p.x, p.y + 10, p.w, p.h - 10);
    ctx.fillRect(p.x + 5, p.y, p.w - 10, 11);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(p.x + 12, p.y + 4, 7, 3);

    // Subtle canvas overlay instructions when not actively playing
    if (s.status === 'ready') {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press Space or click Jump to start', w / 2, h / 2 - 12);
    } else if (s.status === 'gameover') {
      ctx.fillStyle = 'rgba(9, 13, 22, 0.65)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 20px "Bricolage Grotesque", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Run ended · Score ${s.score}`, w / 2, h / 2 - 6);
      ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText('Press Space or click Restart to run again', w / 2, h / 2 + 18);
    }
  }, []);

  const syncHud = useCallback((s: RunnerState) => {
    setHud((prev) => {
      if (prev.status === s.status && prev.score === s.score && prev.best === s.bestScore) {
        return prev;
      }
      return { status: s.status, score: s.score, best: s.bestScore };
    });
  }, []);

  const handleJump = useCallback(() => {
    const next = requestJump(stateRef.current);
    stateRef.current = next;
    syncHud(next);
    drawFrame(next);
  }, [drawFrame, syncHud]);

  const handleReset = useCallback(() => {
    const next = createRunnerState(stateRef.current.bestScore);
    stateRef.current = next;
    syncHud(next);
    drawFrame(next);
  }, [drawFrame, syncHud]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 760 * dpr;
    canvas.height = 280 * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawFrame(stateRef.current);

    let prevScore = 0;
    const loop = (now: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const cur = stateRef.current;
      if (cur.status === 'playing') {
        const next = stepRunner(cur, dt);
        stateRef.current = next;
        if (next.bestScore > loadBestScore()) {
          try {
            window.localStorage.setItem(BEST_KEY, String(next.bestScore));
          } catch {
            // ignore storage errors
          }
        }
        if (next.status !== cur.status || next.score !== prevScore) {
          prevScore = next.score;
          syncHud(next);
        }
        drawFrame(next);
      }

      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = 0;
    };
  }, [drawFrame, syncHud]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        handleJump();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleJump]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-sm font-semibold text-zinc-950">Solaris Rift — Playable Physics Prototype</p>
          <p className="text-xs text-zinc-600">
            Fixed-timestep loop · Coyote time (100ms) · Jump buffer (120ms) · AABB collision
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="font-mono text-xs text-zinc-700" data-testid="game-hud">
            Score <strong className="text-zinc-950">{hud.score}</strong> · Best{' '}
            <strong className="text-blue-700">{hud.best}</strong>
          </div>
          <button
            type="button"
            onClick={handleJump}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {hud.status === 'ready' ? 'Start / Jump' : hud.status === 'gameover' ? 'Restart' : 'Jump'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset game"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-2 text-zinc-600 hover:border-zinc-400 hover:text-zinc-950"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl bg-zinc-950 p-2">
        <canvas
          ref={canvasRef}
          data-testid="solaris-game-canvas"
          onClick={handleJump}
          className="block h-auto w-full cursor-pointer rounded-lg"
          style={{ aspectRatio: '760 / 280' }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <span>Controls: Space, Up Arrow, or click/tap the canvas to jump</span>
        <span className="font-mono">High score persists in localStorage</span>
      </div>
    </div>
  );
}
