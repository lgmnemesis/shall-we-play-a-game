import { Link } from "@tanstack/react-router";
import { authEnabled, signOut } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export function IdentChip() {
  const { user, isPending } = useCurrentUserState();

  if (isPending) {
    return (
      <span className="border border-phosphor/20 px-2 py-1 text-[11px] tracking-wide text-phosphor-mute">
        IDENT
      </span>
    );
  }

  if (user) {
    const label = (user.displayName ?? user.primaryEmail ?? "USER")
      .split(" ")[0]
      ?.toUpperCase();
    return (
      <div className="flex items-center gap-2 text-[11px] tracking-wide text-phosphor">
        <span className="max-w-24 truncate sm:max-w-36">{label}</span>
        {authEnabled ? (
          <button
            type="button"
            onClick={() => void signOut()}
            className="border border-phosphor/30 px-2 py-1 text-phosphor-dim hover:border-phosphor hover:text-phosphor"
          >
            LOGOUT
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <Link
      to="/login"
      className="border border-phosphor/30 px-2 py-1 text-[11px] tracking-wide text-phosphor-dim hover:border-phosphor hover:text-phosphor"
    >
      IDENT
    </Link>
  );
}
