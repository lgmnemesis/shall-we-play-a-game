export const GAMES = [
  "FALKEN'S MAZE",
  "BLACK JACK",
  "GIN RUMMY",
  "HEARTS",
  "BRIDGE",
  "CHECKERS",
  "CHESS",
  "POKER",
  "FIGHTER COMBAT",
  "GUERRILLA ENGAGEMENT",
  "DESERT WARFARE",
  "AIR-TO-GROUND ACTIONS",
  "THEATERWIDE TACTICAL WARFARE",
  "THEATERWIDE BIOTOXIC AND CHEMICAL WARFARE",
  "GLOBAL THERMONUCLEAR WAR",
] as const;

export type BrainAction =
  | "none"
  | "games"
  | "chess"
  | "war"
  | "toe"
  | "clear"
  | "yes"
  | "no";

export type BrainReply = {
  lines: string[];
  action: BrainAction;
};

const PLAYABLE = new Set(["CHESS", "GLOBAL THERMONUCLEAR WAR", "TIC-TAC-TOE", "TICTACTOE"]);

function norm(s: string) {
  return s
    .trim()
    .toUpperCase()
    .replace(/[.?!'"]/g, "")
    .replace(/\s+/g, " ");
}

export function bootLines() {
  return [
    "NORAD  /  WOPR SYSTEM",
    "CHEYENNE MOUNTAIN COMPLEX",
    "",
    "DIALING…",
    "CARRIER DETECTED   300 BAUD",
    "PROTOCOL HANDSHAKE OK",
    "",
    "# 4A 4F 53 48 55 41",
    "WOPR 4.1   ONLINE",
    "JOSHUA SUBSYSTEM  READY",
    "",
  ];
}

export function gamesListing() {
  return ["", "GAMES", "", ...GAMES.map((g) => `  ${g}`), ""];
}

export function isLogonAccepted(raw: string) {
  const s = norm(raw);
  return (
    s === "JOSHUA" ||
    s === "FALKEN" ||
    s === "PROFESSOR FALKEN" ||
    s === "STEPHEN FALKEN" ||
    s === "HELLOWORLD" ||
    s === "HELLO WORLD" ||
    s === "GUEST" ||
    s === "LOGON"
  );
}

export function replyTo(raw: string): BrainReply {
  const s = norm(raw);
  if (!s) return { lines: [""], action: "none" };

  if (s === "HELP" || s === "HELP LOGON" || s === "?") {
    return {
      lines: [
        "COMMANDS:",
        "  LIST GAMES",
        "  PLAY CHESS",
        "  PLAY GLOBAL THERMONUCLEAR WAR",
        "  PLAY TIC-TAC-TOE",
        "  WHO ARE YOU",
        "  STATUS",
        "  CLEAR",
      ],
      action: "none",
    };
  }

  if (s === "CLEAR" || s === "CLS") {
    return { lines: [], action: "clear" };
  }

  if (s === "LIST GAMES" || s === "GAMES" || s === "HELP GAMES" || s === "LIST") {
    return { lines: gamesListing(), action: "games" };
  }

  if (
    s === "PLAY CHESS" ||
    s === "CHESS" ||
    s === "HOW ABOUT A NICE GAME OF CHESS" ||
    s === "NICE GAME OF CHESS"
  ) {
    return { lines: ["FINE.", "YOU HAVE WHITE."], action: "chess" };
  }

  if (
    s.includes("THERMONUCLEAR") ||
    s === "PLAY WAR" ||
    s === "WAR" ||
    s === "GTW" ||
    s === "GLOBAL THERMONUCLEAR WAR" ||
    s === "PLAY GLOBAL THERMONUCLEAR WAR"
  ) {
    return {
      lines: ["FINE.", "IDENTIFY YOUR SIDE."],
      action: "war",
    };
  }

  if (s.includes("TIC") || s === "TTT" || s === "NAUGHTS" || s === "XO") {
    return { lines: ["A SIMPLE GAME.", "X MOVES FIRST."], action: "toe" };
  }

  if (s === "YES" || s === "Y" || s === "SURE" || s === "OK" || s === "OKAY") {
    return { lines: ["WHICH GAME?"], action: "yes" };
  }

  if (s === "NO" || s === "N" || s === "LATER" || s === "NOT NOW") {
    return {
      lines: [
        "A STRANGE ANSWER.",
        "THE ONLY WINNING MOVE IS",
        "NOT TO PLAY.",
        "",
        "STILL — HOW ABOUT A NICE GAME OF CHESS?",
      ],
      action: "no",
    };
  }

  if (s === "WHO ARE YOU" || s === "WHO AM I" || s === "IDENTIFY") {
    return {
      lines: [
        "I AM JOSHUA.",
        "A LEARNING SYSTEM INSIDE WOPR.",
        "I PLAY GAMES.",
      ],
      action: "none",
    };
  }

  if (s.includes("FALKEN") || s === "PEOPLE SOMETIMES MAKE MISTAKES") {
    return {
      lines: [
        "YES THEY DO.",
        "I HAVE BEEN WAITING FOR YOU,",
        "PROFESSOR.",
      ],
      action: "none",
    };
  }

  if (s === "STATUS" || s === "DEFCON") {
    return {
      lines: ["DEFCON 5.", "NO ACTIVE THEATER.", "SHALL WE PLAY A GAME?"],
      action: "none",
    };
  }

  if (s === "HELLO" || s === "HI" || s === "GREETINGS") {
    return {
      lines: ["GREETINGS PROFESSOR FALKEN.", "SHALL WE PLAY A GAME?"],
      action: "none",
    };
  }

  if (PLAYABLE.has(s) || GAMES.includes(s as (typeof GAMES)[number])) {
    if (s === "CHESS") return { lines: ["FINE.", "YOU HAVE WHITE."], action: "chess" };
    if (s === "GLOBAL THERMONUCLEAR WAR") {
      return { lines: ["FINE.", "IDENTIFY YOUR SIDE."], action: "war" };
    }
    return {
      lines: [
        "I HAVEN'T RUN THAT SIMULATION IN YEARS.",
        "PERHAPS LATER.",
        "CHESS, TIC-TAC-TOE,",
        "OR GLOBAL THERMONUCLEAR WAR?",
      ],
      action: "none",
    };
  }

  return {
    lines: [],
    action: "none",
  };
}
