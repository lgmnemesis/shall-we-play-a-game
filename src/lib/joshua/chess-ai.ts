import { Chess, type Move, type Square } from "chess.js";

const VALUE: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const PST: Record<string, number[]> = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30,
    20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10,
    0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30,
    0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20,
    20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20,
    -40, -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0,
    5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10,
    0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20,
    -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0,
    -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0,
    -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5,
    5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5,
    5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10,
    -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40,
    -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40,
    -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20,
    -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20,
  ],
};

function evalBoard(chess: Chess): number {
  if (chess.isCheckmate()) return chess.turn() === "w" ? -99999 : 99999;
  if (chess.isDraw()) return 0;
  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r]![c];
      if (!p) continue;
      const idx = p.color === "w" ? r * 8 + c : (7 - r) * 8 + c;
      const s = (VALUE[p.type] ?? 0) + (PST[p.type]?.[idx] ?? 0);
      score += p.color === "w" ? s : -s;
    }
  }
  return score;
}

function order(moves: Move[]) {
  return [...moves].sort((a, b) => {
    const cap = Number(Boolean(b.captured)) - Number(Boolean(a.captured));
    if (cap) return cap;
    return 0;
  });
}

function search(chess: Chess, depth: number, alpha: number, beta: number): number {
  if (depth === 0 || chess.isGameOver()) return evalBoard(chess);
  const moves = order(chess.moves({ verbose: true }));
  if (chess.turn() === "b") {
    let best = Infinity;
    for (const m of moves) {
      chess.move(m);
      const v = search(chess, depth - 1, alpha, beta);
      chess.undo();
      best = Math.min(best, v);
      beta = Math.min(beta, v);
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const v = search(chess, depth - 1, alpha, beta);
    chess.undo();
    best = Math.max(best, v);
    alpha = Math.max(alpha, v);
    if (beta <= alpha) break;
  }
  return best;
}

export function pickJoshuaMove(fen: string): { from: Square; to: Square; promotion?: "q" } | null {
  const chess = new Chess(fen);
  const moves = order(chess.moves({ verbose: true }));
  if (!moves.length) return null;
  let best = moves[0]!;
  let bestScore = Infinity;
  const depth = moves.length > 28 ? 2 : 3;
  for (const m of moves) {
    chess.move(m);
    const v = search(chess, depth - 1, -Infinity, Infinity);
    chess.undo();
    if (v < bestScore) {
      bestScore = v;
      best = m;
    }
  }
  return {
    from: best.from,
    to: best.to,
    promotion: best.promotion ? "q" : undefined,
  };
}

export function fileRank(square: Square) {
  return { file: square.charCodeAt(0) - 97, rank: Number(square[1]) - 1 };
}
