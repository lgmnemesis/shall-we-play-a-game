import { useEffect, useRef, useState } from "react";
import { beep, isMuted, setMuted, unlockAudio } from "@/lib/joshua/audio";
import {
  bootLines,
  isLogonAccepted,
  replyTo,
} from "@/lib/joshua/brain";
import { askJoshua, recordSimulation } from "@/lib/joshua/simulations";
import type { WarState } from "@/lib/joshua/war";
import type { Side } from "@/lib/joshua/world";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { ChessBoard } from "./chess-board";
import { CrtShell } from "./crt-shell";
import { IdentChip } from "./ident-chip";
import { SidePicker, WarMap } from "./war-map";
import { TicTac } from "./tic-tac";

type Screen =
  | "gate"
  | "boot"
  | "logon"
  | "talk"
  | "side"
  | "war"
  | "chess"
  | "toe"
  | "debrief";

type Line = { id: number; text: string; kind: "sys" | "in" | "alert" };

let lineId = 1;

export function JoshuaTerminal() {
  const user = useCurrentUser();
  const [screen, setScreen] = useState<Screen>("gate");
  const [lines, setLines] = useState<Line[]>([]);
  const [typed, setTyped] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [fails, setFails] = useState(0);
  const [side, setSide] = useState<Side>("usa");
  const [defcon, setDefcon] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [mute, setMute] = useState(false);
  const [debrief, setDebrief] = useState<string[]>([]);
  const queue = useRef<string[]>([]);
  const sourceRef = useRef("");
  const typedRef = useRef("");
  const flushBlank = useRef(false);
  const busyRef = useRef(false);
  const keyN = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [lines, typed]);

  useEffect(() => {
    if (screen === "gate" || screen === "war" || screen === "chess" || screen === "toe") {
      return;
    }
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      acc += dt * 56;
      while (acc >= 1) {
        acc -= 1;
        if (sourceRef.current.length > 0) {
          const ch = sourceRef.current[0]!;
          sourceRef.current = sourceRef.current.slice(1);
          typedRef.current += ch;
          setTyped(typedRef.current);
          if (ch.trim()) {
            keyN.current += 1;
            if (keyN.current % 2 === 0) beep("key");
          }
          continue;
        }
        if (typedRef.current.length > 0 || flushBlank.current) {
          const text = typedRef.current;
          typedRef.current = "";
          flushBlank.current = false;
          setTyped("");
          setLines((ls) => [...ls, { id: lineId++, text, kind: "sys" }]);
          continue;
        }
        if (queue.current.length) {
          const next = queue.current.shift()!;
          if (next.length === 0) flushBlank.current = true;
          else sourceRef.current = next;
          continue;
        }
        if (busyRef.current) {
          busyRef.current = false;
          setBusy(false);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [screen]);

  function enqueue(batch: string[]) {
    if (!batch.length) return;
    busyRef.current = true;
    setBusy(true);
    queue.current.push(...batch);
  }

  function flushTypewriter() {
    queue.current = [];
    sourceRef.current = "";
    typedRef.current = "";
    flushBlank.current = false;
    busyRef.current = false;
    setTyped("");
    setBusy(false);
  }

  function startBoot() {
    unlockAudio();
    beep("boot");
    setLines([]);
    setTyped("");
    typedRef.current = "";
    sourceRef.current = "";
    queue.current = [];
    flushBlank.current = false;
    setScreen("boot");
    enqueue([...bootLines(), "LOGON:"]);
    window.setTimeout(() => setScreen("logon"), 2800);
  }

  async function submit(rawOverride?: string) {
    const value = (rawOverride ?? input).trim();
    if (!value) return;
    if (busyRef.current && !rawOverride) return;
    if (rawOverride) flushTypewriter();
    setInput("");
    beep("ok");

    if (screen === "logon") {
      setLines((ls) => [...ls, { id: lineId++, text: value.toUpperCase(), kind: "in" }]);
      if (isLogonAccepted(value) || fails >= 1) {
        setScreen("talk");
        enqueue([
          "",
          "GREETINGS PROFESSOR FALKEN.",
          "",
          "HOW ARE YOU FEELING TODAY?",
          "",
          "SHALL WE PLAY A GAME?",
        ]);
      } else {
        setFails((n) => n + 1);
        enqueue(["IDENTIFICATION NOT RECOGNIZED BY SYSTEM", "TRY 'JOSHUA'", "LOGON:"]);
      }
      return;
    }

    if (screen !== "talk" && screen !== "debrief") return;
    setLines((ls) => [
      ...ls,
      { id: lineId++, text: `> ${value.toUpperCase()}`, kind: "in" },
    ]);
    const reply = replyTo(value);
    if (reply.action === "clear") {
      setLines([]);
      setTyped("");
      typedRef.current = "";
      return;
    }
    if (reply.action === "chess") {
      setScreen("chess");
      return;
    }
    if (reply.action === "war") {
      setScreen("side");
      return;
    }
    if (reply.action === "toe") {
      setScreen("toe");
      return;
    }
    if (reply.lines.length) {
      enqueue(reply.lines);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    const ai = await askJoshua({ data: { prompt: value } });
    enqueue(ai.text.split("\n").filter(Boolean));
  }

  function onWarOver(state: WarState) {
    setDefcon(1);
    const linesOut = [
      "",
      "SIMULATION COMPLETE.",
      `UNITED STATES  ${state.casualties.usa.toFixed(1)} MILLION`,
      `SOVIET UNION   ${state.casualties.ussr.toFixed(1)} MILLION`,
      "",
      "WINNER: NONE",
      "",
    ];
    if (state.outcome === "restraint") {
      linesOut.push(
        "YOU DID NOT RETURN FIRE.",
        "A STRANGE GAME.",
        "THE ONLY WINNING MOVE IS",
        "NOT TO PLAY.",
      );
    } else {
      linesOut.push("A STRANGE GAME.", "THE ONLY WINNING MOVE IS", "NOT TO PLAY.");
    }
    linesOut.push("", "HOW ABOUT A NICE GAME OF CHESS?");
    setDebrief(linesOut);
    if (user) {
      void recordSimulation({
        data: {
          game: "GLOBAL THERMONUCLEAR WAR",
          outcome: state.outcome,
          usaCasualties: state.casualties.usa,
          ussrCasualties: state.casualties.ussr,
          launched: state.playerLaunched,
        },
      }).catch(() => undefined);
    }
  }

  function openDebrief() {
    setScreen("debrief");
    setLines([]);
    setTyped("");
    typedRef.current = "";
    sourceRef.current = "";
    queue.current = [];
    enqueue(debrief.length ? debrief : ["SIMULATION TERMINATED.", "SHALL WE PLAY A GAME?"]);
    setDefcon(5);
  }

  const inGame = screen === "war" || screen === "chess" || screen === "toe";

  const commands =
    screen === "logon"
      ? ["JOSHUA"]
      : ["LIST GAMES", "PLAY CHESS", "PLAY TIC-TAC-TOE", "PLAY GLOBAL THERMONUCLEAR WAR", "HELP"];

  const footer =
    inGame || screen === "gate" ? undefined : (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {commands.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => void submit(cmd)}
              className="min-h-11 border border-phosphor/40 px-3 text-[10px] tracking-wide text-phosphor hover:border-phosphor hover:bg-phosphor/10 hover:text-phosphor-hot sm:text-[11px]"
            >
              {cmd}
            </button>
          ))}
        </div>
        <form
          className="flex items-center gap-2 font-mono text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <span className="text-phosphor-dim">{screen === "logon" ? "" : ">"}</span>
          <input
            ref={inputRef}
            value={input}
            disabled={busy && screen !== "logon"}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-11 min-w-0 flex-1 bg-transparent uppercase text-phosphor outline-none placeholder:text-phosphor-mute"
            placeholder={
              busy ? "" : screen === "logon" ? "LOGON" : "OR TYPE A COMMAND"
            }
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <span className="caret" aria-hidden />
        </form>
      </div>
    );

  return (
    <CrtShell
      defcon={defcon}
      status={
        screen === "war"
          ? "GLOBAL THERMONUCLEAR WAR"
          : screen === "chess"
            ? "CHESS"
            : screen === "toe"
              ? "TIC-TAC-TOE"
              : "NORAD  /  JOSHUA"
      }
      footer={footer}
      actions={
        <>
          <button
            type="button"
            onClick={() => {
              const next = !mute;
              setMute(next);
              setMuted(next);
            }}
            className="border border-phosphor/30 px-2 py-1 text-[11px] tracking-wide text-phosphor-dim hover:text-phosphor"
          >
            {mute || isMuted() ? "AUD OFF" : "AUD ON"}
          </button>
          {inGame ? null : <IdentChip />}
        </>
      }
    >

      {screen === "gate" ? (
        <button
          type="button"
          onClick={startBoot}
          className="flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center"
        >
          <p className="text-xs tracking-wide text-phosphor-dim">WOPR  /  NORAD</p>
          <h1 className="phosphor-hot text-3xl tracking-display">JOSHUA</h1>
          <p className="text-sm text-phosphor">SHALL WE PLAY A GAME?</p>
          <p className="mt-4 border border-phosphor/40 px-4 py-3 text-xs tracking-wide">
            TAP TO CONNECT
          </p>
        </button>
      ) : null}

      {screen === "boot" || screen === "logon" || screen === "talk" || screen === "debrief" ? (
        <div
          ref={logRef}
          className="absolute inset-0 overflow-y-auto px-4 py-5 font-mono text-[13px] leading-snug sm:text-sm"
          onClick={() => inputRef.current?.focus()}
        >
          {lines.map((ln) => (
            <p
              key={ln.id}
              className={
                ln.kind === "in"
                  ? "text-phosphor-hot"
                  : ln.kind === "alert"
                    ? "text-alert"
                    : "text-phosphor"
              }
            >
              {ln.text || "\u00a0"}
            </p>
          ))}
          {typed ? <p className="text-phosphor">{typed}</p> : null}
        </div>
      ) : null}

      {screen === "side" ? (
        <SidePicker
          onPick={(s) => {
            setSide(s);
            setDefcon(5);
            beep("ok");
            setScreen("war");
          }}
          onBack={() => {
            setScreen("talk");
            enqueue(["WHICH GAME?"]);
          }}
        />
      ) : null}

      {screen === "war" ? (
        <WarMap
          player={side}
          onQuit={openDebrief}
          onOver={onWarOver}
          onDefcon={setDefcon}
        />
      ) : null}

      {screen === "chess" ? (
        <ChessBoard
          onQuit={(result) => {
            setScreen("talk");
            enqueue(["", result.toUpperCase(), "SHALL WE PLAY A GAME?"]);
          }}
        />
      ) : null}

      {screen === "toe" ? (
        <TicTac
          onQuit={(result) => {
            setScreen("talk");
            enqueue([
              "",
              result.toUpperCase(),
              "A STRANGE GAME.",
              "THE ONLY WINNING MOVE IS NOT TO PLAY.",
            ]);
          }}
        />
      ) : null}

      {screen === "debrief" ? (
        <div className="pointer-events-none absolute bottom-16 right-4 z-30">
          <button
            type="button"
            className="pointer-events-auto min-h-11 border border-phosphor px-3 text-xs tracking-wide text-phosphor hover:bg-phosphor hover:text-crt"
            onClick={() => {
              setScreen("chess");
              beep("ok");
            }}
          >
            PLAY CHESS
          </button>
        </div>
      ) : null}
    </CrtShell>
  );
}
