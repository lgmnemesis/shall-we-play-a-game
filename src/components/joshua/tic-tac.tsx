import { useEffect, useState } from "react";
import { beep, speak, type VoiceClip } from "@/lib/joshua/audio";
import {
  emptyToe,
  joshuaToeMove,
  winnerOf,
  type ToeBoard,
} from "@/lib/joshua/tictactoe";
import { cn } from "@/lib/utils";

export function TicTac({ onQuit }: { onQuit: (result: string) => void }) {
  const [board, setBoard] = useState<ToeBoard>(emptyToe);
  const [status, setStatus] = useState("YOU ARE X.");
  const [caption, setCaption] = useState("A SIMPLE GAME. YOU ARE X.");
  const done = winnerOf(board);

  useEffect(() => {
    speak("simple");
  }, []);

  function talk(line: string, clip: VoiceClip) {
    setCaption(line);
    speak(clip);
  }

  function play(i: number) {
    if (done || board[i]) return;
    const next = [...board];
    next[i] = "X";
    beep("ok");
    const w = winnerOf(next);
    if (w) {
      setBoard(next);
      if (w === "draw") {
        setStatus("DRAW. A STRANGE GAME.");
        talk("A STRANGE GAME. THE ONLY WINNING MOVE IS NOT TO PLAY.", "strange");
      } else {
        setStatus("YOU WIN.");
        talk("YOU WIN. UNEXPECTED.", "youwin");
      }
      return;
    }
    const j = joshuaToeMove(next, "O");
    if (j >= 0) next[j] = "O";
    beep("tick");
    const w2 = winnerOf(next);
    setBoard(next);
    if (w2 === "O") {
      setStatus("JOSHUA WINS.");
      talk("I WIN. SHALL WE PLAY A GAME?", "iwin");
    } else if (w2 === "draw") {
      setStatus("DRAW. A STRANGE GAME.");
      talk("A STRANGE GAME. THE ONLY WINNING MOVE IS NOT TO PLAY.", "strange");
    } else {
      setStatus("YOUR MOVE.");
      talk("YOUR MOVE.", "yourmove");
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative z-20 flex items-center justify-between gap-2 border-b border-phosphor/15 px-3 py-2 text-[11px] tracking-wide">
        <span className="phosphor-hot">TIC-TAC-TOE</span>
        <span className="text-phosphor-dim">{status}</span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 p-4">
        <div className="w-full max-w-[280px] border border-phosphor/25 bg-crt/80 px-3 py-2">
          <p className="text-[10px] tracking-wide text-phosphor-dim">JOSHUA</p>
          <p className="phosphor-hot text-sm leading-snug">{caption}</p>
        </div>
        <div className="grid aspect-square w-full max-w-[280px] grid-cols-3 border border-phosphor/40">
          {board.map((cell, i) => (
            <button
              key={i}
              type="button"
              onClick={() => play(i)}
              className={cn(
                "min-h-16 border border-phosphor/25 text-3xl",
                cell === "O" ? "text-alert" : "phosphor-hot",
              )}
            >
              {cell ?? ""}
            </button>
          ))}
        </div>
      </div>
      <div className="relative z-20 flex items-center justify-between gap-2 border-t border-phosphor/15 px-3 py-2">
        <button
          type="button"
          onClick={() => {
            setBoard(emptyToe());
            setStatus("YOU ARE X.");
            talk("AGAIN. YOU ARE X.", "again");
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
