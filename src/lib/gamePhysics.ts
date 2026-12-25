export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Obstacle extends Rect {
  id: number;
  kind: 'pillar' | 'beacon';
  cleared: boolean;
}

export interface RunnerState {
  status: 'ready' | 'playing' | 'gameover';
  width: number;
  height: number;
  groundY: number;
  player: {
    x: number;
    y: number;
    w: number;
    h: number;
    vy: number;
    grounded: boolean;
    coyoteTimer: number;
    jumpBufferTimer: number;
  };
  speed: number;
  distance: number;
  score: number;
  bestScore: number;
  spawnCooldown: number;
  obstacles: Obstacle[];
  nextObstacleId: number;
  elapsed: number;
}

export const GRAVITY = 2150;
export const JUMP_VELOCITY = -760;
export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER_TIME = 0.12;
export const BASE_SPEED = 320;
export const MAX_SPEED = 620;

export function createRunnerState(bestScore = 0, width = 760, height = 280): RunnerState {
  const groundY = height - 48;
  const playerH = 38;
  return {
    status: 'ready',
    width,
    height,
    groundY,
    player: {
      x: 92,
      y: groundY - playerH,
      w: 26,
      h: playerH,
      vy: 0,
      grounded: true,
      coyoteTimer: COYOTE_TIME,
      jumpBufferTimer: 0,
    },
    speed: BASE_SPEED,
    distance: 0,
    score: 0,
    bestScore,
    spawnCooldown: 1.0,
    obstacles: [],
    nextObstacleId: 1,
    elapsed: 0,
  };
}

export function aabbOverlap(a: Rect, b: Rect, padding = 3): boolean {
  return (
    a.x + padding < b.x + b.w - padding &&
    a.x + a.w - padding > b.x + padding &&
    a.y + padding < b.y + b.h - padding &&
    a.y + a.h - padding > b.y + padding
  );
}

export function requestJump(state: RunnerState): RunnerState {
  if (state.status === 'ready') {
    return {
      ...state,
      status: 'playing',
      player: {
        ...state.player,
        vy: JUMP_VELOCITY,
        grounded: false,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
      },
    };
  }
  if (state.status === 'gameover') {
    return {
      ...createRunnerState(state.bestScore, state.width, state.height),
      status: 'playing',
      player: {
        ...createRunnerState(state.bestScore, state.width, state.height).player,
        vy: JUMP_VELOCITY,
        grounded: false,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
      },
    };
  }
  return {
    ...state,
    player: {
      ...state.player,
      jumpBufferTimer: JUMP_BUFFER_TIME,
    },
  };
}

export function stepRunner(
  state: RunnerState,
  dtRaw: number,
  rng: () => number = Math.random,
): RunnerState {
  if (state.status !== 'playing') return state;

  // Clamp delta to prevent tunneling on tab switches
  const dt = Math.min(Math.max(dtRaw, 0), 0.05);
  const elapsed = state.elapsed + dt;
  const speed = Math.min(MAX_SPEED, BASE_SPEED + elapsed * 11);
  const distance = state.distance + speed * dt;

  let { y, vy, grounded, coyoteTimer, jumpBufferTimer } = state.player;
  coyoteTimer = grounded ? COYOTE_TIME : Math.max(0, coyoteTimer - dt);
  jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

  if (jumpBufferTimer > 0 && coyoteTimer > 0) {
    vy = JUMP_VELOCITY;
    grounded = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
  }

  vy += GRAVITY * dt;
  y += vy * dt;

  const floorY = state.groundY - state.player.h;
  if (y >= floorY) {
    y = floorY;
    vy = 0;
    grounded = true;
  } else {
    grounded = false;
  }

  let nextId = state.nextObstacleId;
  let spawnCooldown = state.spawnCooldown - dt;
  let bonus = 0;

  const obstacles: Obstacle[] = [];
  for (const obs of state.obstacles) {
    const nx = obs.x - speed * dt;
    let cleared = obs.cleared;
    if (!cleared && nx + obs.w < state.player.x) {
      cleared = true;
      bonus += obs.kind === 'beacon' ? 15 : 10;
    }
    if (nx + obs.w > -40) {
      obstacles.push({ ...obs, x: nx, cleared });
    }
  }

  if (spawnCooldown <= 0) {
    const isBeacon = rng() < 0.34;
    const h = isBeacon ? 34 + Math.floor(rng() * 14) : 38 + Math.floor(rng() * 24);
    const w = isBeacon ? 26 : 22 + Math.floor(rng() * 14);
    obstacles.push({
      id: nextId++,
      kind: isBeacon ? 'beacon' : 'pillar',
      x: state.width + 24,
      y: isBeacon ? state.groundY - h - 38 : state.groundY - h,
      w,
      h,
      cleared: false,
    });
    const minGap = Math.max(0.75, 1.35 - elapsed * 0.014);
    spawnCooldown = minGap + rng() * 0.65;
  }

  const playerRect: Rect = {
    x: state.player.x,
    y,
    w: state.player.w,
    h: state.player.h,
  };

  let collided = false;
  for (const obs of obstacles) {
    if (aabbOverlap(playerRect, obs, 3)) {
      collided = true;
      break;
    }
  }

  const baseScore = Math.floor(distance / 28);
  const previousBonusScore = state.score - Math.floor(state.distance / 28);
  const score = Math.max(state.score, baseScore + Math.max(0, previousBonusScore) + bonus);
  const bestScore = Math.max(state.bestScore, score);

  return {
    ...state,
    status: collided ? 'gameover' : 'playing',
    elapsed,
    speed,
    distance,
    score,
    bestScore,
    spawnCooldown,
    obstacles,
    nextObstacleId: nextId,
    player: {
      ...state.player,
      y,
      vy,
      grounded,
      coyoteTimer,
      jumpBufferTimer,
    },
  };
}
