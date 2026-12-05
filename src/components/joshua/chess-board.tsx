import { useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { pickJoshuaMove } from "@/lib/joshua/chess-ai";
import { beep } from "@/lib/joshua/audio";
import { cn } from "@/lib/utils";
import { ChessPiece } from "./chess-piece";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

export function ChessBoard({ onQuit }: { onQuit: (result: string) => void }) {
  const [fen, setFen] = useState(() => new Chess().fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [thinking, setThinking] = useState(false);
  const [status, setStatus] = useState("YOUR MOVE. WHITE.");
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null);
  const chess = useMemo(() => new Chess(fen), [fen]);

  const legal = selected
    ? chess.moves({ square: selected, verbose: true }).map((m) => m.to)
    : [];

  const checkSq = chess.inCheck()
    ? (chess
        .board()
        .flat()
        .find((p) => p && p.type === "k" && p.color === chess.turn())?.square ?? null)
    : null;

  function applyMove(from: Square, to: Square) {
    const next = new Chess(fen);
    const moved = next.move({
      from,
      to,
      promotion: "q",
    });
    if (!moved) return;
    beep("ok");
    setSelected(null);
    setLast({ from, to });
    setFen(next.fen());
    if (next.isGameOver()) {
      finish(next);
      return;
    }
    setThinking(true);
    setStatus("JOSHUA IS THINKING…");
    window.setTimeout(() => {
      const reply = pickJoshuaMove(next.fen());
      if (reply) {
        const done = next.move(reply);
        if (done) setLast({ from: done.from, to: done.to });
      }
      beep("tick");
      setFen(next.fen());
      setThinking(false);
      if (next.isGameOver()) finish(next);
      else setStatus(next.inCheck() ? "CHECK." : "YOUR MOVE.");
    }, 80);
  }

  function finish(g: Chess) {
    if (g.isCheckmate()) {
      const line = g.turn() === "b" ? "CHECKMATE. YOU WIN." : "CHECKMATE. JOSHUA WINS.";
      setStatus(line);
    } else {
      setStatus("STALEMATE. A DRAW.");
    }
  }

  function clickSquare(sq: Square) {
    if (thinking || chess.isGameOver() || chess.turn() !== "w") return;
    const piece = chess.get(sq);
    if (selected && legal.includes(sq)) {
      applyMove(selected, sq);
      return;
    }
    if (piece && piece.color === "w") {
      setSelected(sq);
      beep("key");
      return;
    }
    setSelected(null);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative z-20 flex items-center justify-between gap-2 border-b border-phosphor/15 px-3 py-2 text-[11px] tracking-wide">
        <span className="phosphor-hot">CHESS</span>
        <span className="text-phosphor-dim">{status}</span>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center p-3">
        <div className="grid aspect-square w-full max-w-[min(100%,560px)] grid-cols-8 border border-phosphor/50">
          {Array.from({ length: 64 }, (_, i) => {
            const file = i % 8;
            const rank = 7 - Math.floor(i / 8);
            const sq = `${FILES[file]}${rank + 1}` as Square;
            const piece = chess.get(sq);
            const dark = (file + rank) % 2 === 0;
            const isSel = selected === sq;
            const isLegal = legal.includes(sq);
            const isLast = last?.from === sq || last?.to === sq;
            const inCheck = checkSq === sq;
            return (
              <button
                key={sq}
                type="button"
                aria-label={sq}
                onClick={() => clickSquare(sq)}
                className={cn(
                  "relative flex min-h-10 items-center justify-center sm:min-h-12",
                  dark ? "bg-phosphor/16" : "bg-crt-elevated",
                  isLast && "bg-phosphor/22",
                  isSel && "bg-phosphor/38",
                  inCheck && "bg-alert/35",
                )}
              >
                {file === 0 ? (
                  <span className="absolute left-0.5 top-0.5 text-[9px] text-phosphor-dim">
                    {rank + 1}
                  </span>
                ) : null}
                {rank === 0 ? (
                  <span className="absolute bottom-0.5 right-0.5 text-[9px] text-phosphor-dim">
                    {FILES[file]}
                  </span>
                ) : null}
                {piece ? (
                  <ChessPiece
                    type={piece.type}
                    color={piece.color}
                    className="size-[78%] max-h-14 max-w-14"
                  />
                ) : null}
                {isLegal ? (
                  <span
                    className={cn(
                      "absolute rounded-full",
                      piece
                        ? "inset-1 border border-phosphor/80"
                        : "size-2.5 bg-phosphor/80",
                    )}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
      <div className="relative z-20 flex items-center justify-between gap-2 border-t border-phosphor/15 px-3 py-2">
        <button
          type="button"
          onClick={() => {
            setFen(new Chess().fen());
            setSelected(null);
            setLast(null);
            setStatus("YOUR MOVE. WHITE.");
            beep("ok");
          }}
          className="min-h-11 border border-phosphor/30 px-3 text-xs tracking-wide text-phosphor-dim hover:border-phosphor hover:text-phosphor"
        >
          RESET
        </button>
        <button
          type="button"
          onClick={() => onQuit(status)}
          className="min-h-11 border border-phosphor/30 px-3 text-xs tracking-wide text-phosphor-dim hover:border-phosphor hover:text-phosphor"
        >
          TERMINATE
        </button>
      </div>
    </div>
  );
}
