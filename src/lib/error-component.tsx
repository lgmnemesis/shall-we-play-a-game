import type { ErrorComponentProps } from "@tanstack/react-router";

export function AppErrorComponent({ error }: ErrorComponentProps) {
  return (
    <main className="grid min-h-dvh place-items-center bg-crt px-6 text-center text-phosphor">
      <div className="max-w-md space-y-3 font-mono">
        <p className="text-xs tracking-wide text-alert">SYSTEM FAULT</p>
        <h1 className="phosphor-hot text-xl tracking-display">WOPR HALT</h1>
        <p className="text-sm break-words text-phosphor-dim">
          {error.message || "UNEXPECTED CONDITION. RELOAD THE TERMINAL."}
        </p>
      </div>
    </main>
  );
}
