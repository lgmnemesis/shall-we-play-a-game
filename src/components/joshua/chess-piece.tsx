import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PieceType = "p" | "n" | "b" | "r" | "q" | "k";
type PieceColor = "w" | "b";

const NAMES: Record<`${PieceColor}${PieceType}`, string> = {
  wp: "white pawn",
  wn: "white knight",
  wb: "white bishop",
  wr: "white rook",
  wq: "white queen",
  wk: "white king",
  bp: "black pawn",
  bn: "black knight",
  bb: "black bishop",
  br: "black rook",
  bq: "black queen",
  bk: "black king",
};

function Base({ y = 62 }: { y?: number }) {
  return (
    <>
      <path d={`M18 ${y} H62 L66 ${y + 6} H14 Z`} />
      <rect x="12" y={y + 6} width="56" height="6" />
    </>
  );
}

function Pawn() {
  return (
    <>
      <circle cx="40" cy="22" r="10" />
      <ellipse cx="40" cy="34" rx="13" ry="4" />
      <path d="M30 36 L50 36 L54 58 H26 Z" />
      <path d="M24 58 H56 L60 64 H20 Z" />
      <rect x="16" y="64" width="48" height="6" />
    </>
  );
}

function Knight() {
  return (
    <>
      <path d="M20 70 V63 L29 52 L24 44 L16 38 L22 28 L20 18 L30 12 L28 6 L38 12 L47 6 L52 16 L64 22 L60 32 L50 34 L56 42 L46 52 L54 61 V70 Z" />
      <circle cx="52" cy="23" r="2" fill="var(--color-crt)" stroke="none" />
      <path d="M36 28 L44 36" fill="none" strokeWidth="2" />
      <Base />
    </>
  );
}

function Bishop() {
  return (
    <>
      <circle cx="40" cy="11" r="4" />
      <path d="M40 15 L54 40 H26 Z" />
      <path d="M28 40 H52 L56 50 H24 Z" />
      <path d="M26 50 H54 L58 58 H22 Z" />
      <path d="M36 20 V36" fill="none" strokeWidth="2.4" />
      <Base />
    </>
  );
}

function Rook() {
  return (
    <>
      <path d="M16 10 H28 V18 H34 V10 H46 V18 H52 V10 H64 V28 H16 Z" />
      <path d="M20 28 H60 V50 H20 Z" />
      <path d="M16 50 H64 L68 58 H12 Z" />
      <Base />
    </>
  );
}

function Queen() {
  return (
    <>
      <circle cx="16" cy="16" r="3.2" />
      <circle cx="28" cy="10" r="3.2" />
      <circle cx="40" cy="8" r="3.4" />
      <circle cx="52" cy="10" r="3.2" />
      <circle cx="64" cy="16" r="3.2" />
      <path d="M16 16 L24 36 H56 L64 16 L52 32 L40 14 L28 32 Z" />
      <path d="M24 36 H56 L58 48 H22 Z" />
      <path d="M20 48 H60 L64 58 H16 Z" />
      <Base />
    </>
  );
}

function King() {
  return (
    <>
      <path d="M40 6 V18 M34 12 H46" fill="none" strokeWidth="3.2" />
      <path d="M22 22 H58 L54 32 H26 Z" />
      <path d="M24 32 H56 L58 46 H22 Z" />
      <path d="M20 46 H60 L64 58 H16 Z" />
      <Base />
    </>
  );
}

const BODY: Record<PieceType, () => ReactNode> = {
  p: Pawn,
  n: Knight,
  b: Bishop,
  r: Rook,
  q: Queen,
  k: King,
};

export function ChessPiece({
  type,
  color,
  className,
}: {
  type: PieceType;
  color: PieceColor;
  className?: string;
}) {
  const Body = BODY[type];
  const white = color === "w";
  return (
    <svg
      viewBox="0 0 80 80"
      className={cn("chess-piece pointer-events-none", className)}
      aria-label={NAMES[`${color}${type}`]}
    >
      <g
        fill={
          white
            ? "var(--color-phosphor-hot)"
            : "color-mix(in oklab, var(--color-alert) 42%, var(--color-crt))"
        }
        stroke={white ? "var(--color-phosphor)" : "var(--color-alert)"}
        strokeWidth={white ? 2 : 2.4}
        strokeLinejoin="round"
        strokeLinecap="round"
        style={{
          filter: white
            ? "drop-shadow(0 0 3px color-mix(in oklab, var(--color-phosphor-hot) 80%, transparent))"
            : "drop-shadow(0 0 3px color-mix(in oklab, var(--color-alert) 70%, transparent))",
        }}
      >
        <Body />
      </g>
    </svg>
  );
}
