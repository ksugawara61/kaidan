import type { Pos, Tile } from "../../domain/state/types.ts";

/**
 * 1 マス幅の通路を掘るための経路探索。
 * 床が 2×2 のかたまりになるマスを避け、今ある床（部屋・通路）は安く通る。
 * 避けられない配置では重みを払って掘るので、つながることを優先する。
 */

export type Grid = {
  readonly width: number;
  readonly height: number;
  readonly tiles: Tile[];
};

/** 今ある床を通る重み */
const FLOOR_COST = 4;
/**
 * 壁を掘る重み。今ある床を使う方を少しだけ安くする。
 * 差を大きくすると、通路が部屋や前の通路に寄り集まって数が減り、逃げ道が少なくなる
 */
const DIG_COST = 5;
/** 向きを変える重み。曲がりくねった通路にしない */
const TURN_COST = 3;
/** 掘ると床が 2×2 になるマスの重み。通路の長さより十分に大きくする */
const WIDE_COST = 1000;

/** 上・右・下・左。添字が偶数なら縦、奇数なら横 */
const STEPS: readonly Pos[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

const isFloor = (grid: Grid, x: number, y: number): boolean =>
  grid.tiles[y * grid.width + x] !== "wall";

/** p を掘ると、p を含む 2×2 のどれかが全部床になるか。from（1 つ前のマス）は床として数える */
const makesWide = (grid: Grid, p: Pos, from: Pos): boolean => {
  const floor = (x: number, y: number) =>
    (x === from.x && y === from.y) || isFloor(grid, x, y);
  return [
    [-1, -1],
    [0, -1],
    [-1, 0],
    [0, 0],
  ].some(([dx = 0, dy = 0]) =>
    [0, 1].every((ox) =>
      [0, 1].every((oy) => {
        const x = p.x + dx + ox;
        const y = p.y + dy + oy;
        return (x === p.x && y === p.y) || floor(x, y);
      }),
    ),
  );
};

/** 外周の壁は掘らない */
const inner = (grid: Grid, p: Pos): boolean =>
  p.x > 0 && p.y > 0 && p.x < grid.width - 1 && p.y < grid.height - 1;

/** from から to へ 1 歩進む重み */
const stepCost = (grid: Grid, from: Pos, to: Pos): number => {
  if (isFloor(grid, to.x, to.y)) return FLOOR_COST;
  return makesWide(grid, to, from) ? DIG_COST + WIDE_COST : DIG_COST;
};

type Entry = {
  readonly cost: number;
  readonly order: number;
  readonly state: number;
};

/** 重みの小さい順、同じ重みなら入れた順に取り出す二分ヒープ */
type Queue = { readonly heap: Entry[]; order: number };

const less = (heap: readonly Entry[], i: number, j: number): boolean => {
  const a = heap[i] as Entry;
  const b = heap[j] as Entry;
  return a.cost < b.cost || (a.cost === b.cost && a.order < b.order);
};

const swap = (heap: Entry[], i: number, j: number): void => {
  [heap[i], heap[j]] = [heap[j] as Entry, heap[i] as Entry];
};

const push = (queue: Queue, cost: number, state: number): void => {
  const { heap } = queue;
  heap.push({ cost, order: queue.order++, state });
  for (let i = heap.length - 1; i > 0 && less(heap, i, (i - 1) >> 1);) {
    swap(heap, i, (i - 1) >> 1);
    i = (i - 1) >> 1;
  }
};

const sink = (heap: Entry[]): void => {
  for (let i = 0; ;) {
    const l = i * 2 + 1;
    const c = l + 1 < heap.length && less(heap, l + 1, l) ? l + 1 : l;
    if (c >= heap.length || !less(heap, c, i)) return;
    swap(heap, c, i);
    i = c;
  }
};

const pop = ({ heap }: Queue): Entry | undefined => {
  const top = heap[0];
  const last = heap.pop();
  if (heap.length > 0 && last) {
    heap[0] = last;
    sink(heap);
  }
  return top;
};

type Search = {
  readonly grid: Grid;
  readonly best: number[];
  readonly prev: Int32Array;
  readonly queue: Queue;
};

const toPos = (grid: Grid, state: number): Pos => {
  const cell = state >> 2;
  return { x: cell % grid.width, y: Math.floor(cell / grid.width) };
};

/** state（マス×向き）から 4 方向へ広げる */
const expand = (search: Search, state: number, cost: number): void => {
  const { grid, best, prev, queue } = search;
  const at = toPos(grid, state);
  STEPS.forEach((d, dir) => {
    const to = { x: at.x + d.x, y: at.y + d.y };
    if (!inner(grid, to)) return;
    const turn = dir === (state & 3) ? 0 : TURN_COST;
    const next = ((to.y * grid.width + to.x) << 2) | dir;
    const total = cost + stepCost(grid, at, to) + turn;
    if (total >= (best[next] ?? Infinity)) return;
    best[next] = total;
    prev[next] = state;
    push(queue, total, next);
  });
};

/** 経路のマスを a 側から順に並べる */
const trace = (search: Search, goal: number): Pos[] => {
  const path: Pos[] = [];
  for (let s = goal; s >= 0; s = search.prev[s] ?? -1) {
    path.unshift(toPos(search.grid, s));
  }
  return path;
};

/**
 * a から b までの、掘る重みが最も小さい 4 方向の経路を返す。
 * vertical が true なら縦に、false なら横に出る向きを優先する（L 字の曲がり方を乱数で変える）
 */
export const routeCorridor = (
  grid: Grid,
  a: Pos,
  b: Pos,
  vertical: boolean,
): Pos[] => {
  const size = grid.width * grid.height * 4;
  const search: Search = {
    grid,
    best: Array.from({ length: size }, () => Infinity),
    prev: new Int32Array(size).fill(-1),
    queue: { heap: [], order: 0 },
  };
  const startCell = (a.y * grid.width + a.x) << 2;
  [0, 1, 2, 3].forEach((dir) => {
    const cost = (dir % 2 === 0) === vertical ? 0 : 1;
    search.best[startCell | dir] = cost;
    push(search.queue, cost, startCell | dir);
  });
  const goalCell = b.y * grid.width + b.x;
  for (let e = pop(search.queue); e; e = pop(search.queue)) {
    if (e.cost > (search.best[e.state] ?? Infinity)) continue;
    if (e.state >> 2 === goalCell) return trace(search, e.state);
    expand(search, e.state, e.cost);
  }
  return [a];
};
