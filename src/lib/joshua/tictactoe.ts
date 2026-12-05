export type Mark = "X" | "O" | null;
export type ToeBoard = Mark[];

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export function emptyToe(): ToeBoard {
  return Array.from({ length: 9 }, () => null);
}

export function winnerOf(board: ToeBoard): "X" | "O" | "draw" | null {
  for (const [a, b, c] of LINES) {
    const v = board[a];
    if (v && v === board[b] && v === board[c]) return v;
  }
  if (board.every(Boolean)) return "draw";
  return null;
}

function score(board: ToeBoard, ai: "X" | "O"): number {
  const w = winnerOf(board);
  if (w === ai) return 10;
  if (w && w !== "draw") return -10;
  return 0;
}

function minimax(board: ToeBoard, turn: "X" | "O", ai: "X" | "O"): { i: number; v: number } {
  const done = winnerOf(board);
  if (done) return { i: -1, v: score(board, ai) };
  const other = turn === "X" ? "O" : "X";
  let best = { i: -1, v: turn === ai ? -Infinity : Infinity };
  for (let i = 0; i < 9; i++) {
    if (board[i]) continue;
    board[i] = turn;
    const r = minimax(board, other, ai);
    board[i] = null;
    if (turn === ai ? r.v > best.v : r.v < best.v) best = { i, v: r.v };
  }
  return best;
}

export function joshuaToeMove(board: ToeBoard, ai: "X" | "O" = "O"): number {
  return minimax([...board], ai, ai).i;
}
