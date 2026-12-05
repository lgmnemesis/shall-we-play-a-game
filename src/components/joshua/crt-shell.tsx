import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function CrtShell({
  children,
  defcon,
  status,
  footer,
  actions,
  className,
}: {
  children: ReactNode;
  defcon?: 1 | 2 | 3 | 4 | 5;
  status?: string;
  footer?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className="crt-bezel flex h-dvh flex-col p-2 sm:p-3">
      <div
        className={cn(
          "crt-glass flicker flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-phosphor/25",
          className,
        )}
      >
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-phosphor/20 px-3 py-2 text-[11px] tracking-wide text-phosphor sm:text-xs">
          <div className="min-w-0">
            <p className="phosphor-hot truncate tracking-display">WOPR 4.1</p>
            <p className="truncate text-phosphor-dim">CHEYENNE MOUNTAIN</p>
          </div>
          <p className="hidden truncate text-phosphor-dim md:block">
            {status ?? "NORAD  /  JOSHUA"}
          </p>
          <div className="flex items-center gap-2">
            {actions}
            <DefconBadge level={defcon ?? 5} />
          </div>
        </header>
        <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
        </div>
        {footer ? (
          <div className="relative z-20 shrink-0 border-t border-phosphor/20 px-3 py-2">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function DefconBadge({ level }: { level: 1 | 2 | 3 | 4 | 5 }) {
  const hot = level <= 2;
  return (
    <div
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-sm border text-center",
        hot
          ? "border-alert text-alert"
          : "border-phosphor/40 text-phosphor",
      )}
    >
      <span className="text-[9px] tracking-wide">DEFCON</span>
      <span className={cn("text-lg leading-none", hot && "phosphor-hot")}>
        {level}
      </span>
    </div>
  );
}
