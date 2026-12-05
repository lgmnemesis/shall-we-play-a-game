# Shall We Play a Game?

A WarGames-inspired Joshua terminal with chess, tic-tac-toe, and Global Thermonuclear War.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

![Joshua boot screen](screenshots/joshua-boot.png)

## What it does

Shall We Play a Game? is a browser recreation of the WOPR / Joshua terminal from *WarGames*. It boots on a CRT-style console, accepts a logon, lists the classic game menu, and lets you play the games that are wired up: chess, tic-tac-toe, and Global Thermonuclear War.

Joshua's scripted brain answers the familiar lines locally. If `XAI_API_KEY` is set, free-form prompts that the script does not handle can be sent to an xAI chat model; when it is unset, Joshua stays on the local replies.

## Key features

- Boot sequence, logon, and `HELP` / `LIST GAMES` flow in a Cheyenne Mountain chrome
- Playable chess (chess.js plus a local opponent), tic-tac-toe, and a theater-map war game with a DEFCON clock
- Optional voice/UI toggle (`AUD ON` / `AUD OFF`)
- Scripted Joshua replies that do not require a network
- Optional xAI-backed replies for unrecognized commands when `XAI_API_KEY` is set
- Optional federated sign-in; signed-in sessions can record war-game simulations
- Postgres when `DATABASE_URL` is set; otherwise an in-process PGLite database

## Tech stack

- [TanStack Start](https://tanstack.com/start) and [TanStack Router](https://tanstack.com/router), React 19, Vite, Tailwind CSS 4
- [chess.js](https://github.com/jhlywa/chess.js) for the chess rules
- [Better Auth](https://www.better-auth.com/) with optional Grok auth-broker federation
- [Kysely](https://kysely.dev/) over Neon/Postgres or [PGLite](https://pglite.dev/)
- The repo also includes the Grok App Builder scaffold under `.grok/` and `AGENTS.md`

## Quickstart

**Prerequisites:** Node.js and npm.

```bash
npm ci
npm run dev
```

The dev server listens on <http://localhost:8080> (`0.0.0.0:8080`). Auth is off by default, and a missing `DATABASE_URL` uses PGLite. You can play the terminal with no other configuration. Accepted demo logons include `JOSHUA`, `FALKEN`, and `GUEST`.

Other scripts that exist in this repo:

```bash
npm run build          # production build, then db:migrate
npm run db:migrate     # apply SQL in migrations/ when DATABASE_URL is set
npm run preview        # vite preview
npm run typecheck
npm test
npm run lint
npm run format
```

`npm run build:dev` is also defined.

### Environment variables

Use names only. Do not commit secret values. None of these are required to play locally.

| Variable | What it is for |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon works). Unset uses in-process PGLite. |
| `VITE_AUTH_ENABLED` | Set to `true` to enable sign-in. `false` (the shipped default) leaves auth off. |
| `GROK_AUTH_ISSUER` | OIDC issuer for the Grok auth broker. Optional; a default is compiled in. |
| `GROK_AUTH_CLIENT_ID` | OAuth client id for federated sign-in. |
| `GROK_AUTH_CLIENT_SECRET` | OAuth client secret for federated sign-in. When this pair is unset, federated sign-in stays off. |
| `BETTER_AUTH_URL` | Public origin of this app, used as the Better Auth base URL when deployed. |
| `BETTER_AUTH_SECRET` | Signing secret for Better Auth sessions in production. |
| `XAI_API_KEY` | API key for optional xAI chat completions when Joshua does not recognize a command. Unset, the terminal stays on its scripted brain. |
| `VITE_PUBLIC_HOSTNAME` | Public hostname advertised to the client. |
| `VITE_STUN_URLS` | STUN server list for WebRTC peer connections. |

Local email/password sign-in exists as a code flag in `src/lib/auth/email-password.ts` and is off by default.

## Project structure

```
src/routes/                Home (the terminal) and auth API
src/components/joshua/     CRT shell, terminal, chess board, tic-tac-toe, war map
src/lib/joshua/            Scripted brain, chess AI, war simulation, audio
src/lib/auth/              Better Auth server, client, and gates
src/lib/db.ts              Postgres or PGLite
migrations/                SQL migrations applied when DATABASE_URL is set
scripts/                   Dev, migrate, and tests
server/                    Host middleware
public/                    Static assets
screenshots/               UI captures
```

## How it works

The only product page is the terminal. `src/lib/joshua/brain.ts` handles boot lines, logon, the games list, and the scripted dialogue. Choosing chess, tic-tac-toe, or Global Thermonuclear War opens the matching view. Unrecognized lines go to `askJoshua`, which calls xAI when `XAI_API_KEY` is set and otherwise returns the familiar "I DO NOT UNDERSTAND THAT COMMAND" prompt.

Auth, when enabled, runs Better Auth at `/api/auth/*`. Signed-in play can record simulation results through server functions in `src/lib/joshua/simulations.ts`.

## Contributing

Issues and pull requests are welcome. Run `npm test` and `npm run typecheck` before you open a PR. Do not commit API keys or other secret values.

## License

This project is licensed under the MIT License. Copyright (c) 2026 lgmnemesis. See [LICENSE](LICENSE).
