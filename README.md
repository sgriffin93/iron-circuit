# IRON CIRCUIT

Download the Android APK: [iron-circuit-debug.apk](https://github.com/sgriffin93/iron-circuit/raw/main/iron-circuit-debug.apk)

A wrestling career sim. You are the worker, not the booker. Train, take dates, work the match, and protect the finish.

This is the playable app. Open it in Cursor and keep building from here. Do not start a new project.

## Run it

Node 22.

```bash
npm install
npm run dev
```

Then open [http://localhost:8080](http://localhost:8080).

`npm run typecheck` checks the game. `npm run build` is the production build.

Auth and the database are off. The career lives in the browser save.

## Where the game is

| What | Where |
|---|---|
| Match flow (clock, control, pins, cards) | `src/lib/game/star-call.ts` |
| Broadcast console (ring, fire, count) | `src/components/game/star-call-screen.tsx` |
| Mounted from | `src/components/game/match-screen.tsx` |
| Career, bookings, office | `src/lib/game/superstar.ts` |
| Save / actions | `src/store/game-store.ts` |
| Types | `src/lib/game/types.ts` |
| Art the app actually serves | `public/` |

`AGENTS.md` is the Grok sandbox contract. Ignore it in Cursor. Follow `.cursor/rules/iron-circuit.mdc`.

## Already in the match

The bout runs on the booked minute clock, not a four-act checklist. On top, underneath, or fifty-fifty changes the hand. Fire builds while you sell. Three connected offense spots pop the building. A cover opens a live count. A botch does not burn the clock.
