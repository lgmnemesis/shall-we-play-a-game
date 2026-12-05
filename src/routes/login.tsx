import { createFileRoute, Link } from "@tanstack/react-router";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  return (
    <main className="crt-bezel grid min-h-dvh place-items-center p-4">
      <div className="crt-glass w-full max-w-md space-y-5 rounded-md border border-phosphor/25 p-6">
        <div className="space-y-1">
          <p className="text-xs tracking-wide text-phosphor-dim">WOPR  /  IDENT</p>
          <h1 className="phosphor-hot text-2xl tracking-display">LOGON</h1>
          <p className="text-sm text-phosphor-dim">
            RECORD SIMULATIONS TO YOUR ACCOUNT. THE TERMINAL STILL RUNS AS GUEST.
          </p>
        </div>
        {authEnabled ? (
          <div className="space-y-2">
            {GROK_PROVIDERS.map((p) => (
              <button
                key={p.providerId}
                type="button"
                onClick={() => signIn(p.providerId, { callbackURL: "/" })}
                className="min-h-11 w-full border border-phosphor/40 px-4 text-sm tracking-wide text-phosphor hover:border-phosphor hover:bg-phosphor hover:text-crt"
              >
                CONTINUE WITH {p.label.toUpperCase()}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-phosphor-dim">SIGN-IN IS DISABLED.</p>
        )}
        <Link
          to="/"
          className="inline-block text-xs tracking-wide text-phosphor-dim hover:text-phosphor"
        >
          RETURN TO TERMINAL
        </Link>
      </div>
    </main>
  );
}
