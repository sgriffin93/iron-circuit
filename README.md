# IRON CIRCUIT

Download the Android APK: [iron-circuit-debug.apk](https://github.com/sgriffin93/iron-circuit/raw/main/iron-circuit-debug.apk)

That file is the full phone build. The ring, gym, portraits, posters, and typefaces are packed inside it. The in-game update checker reads [version.json](https://raw.githubusercontent.com/sgriffin93/iron-circuit/main/version.json).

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

## Android APK

The phone build is a Capacitor wrap of the same game. It needs Node 22, JDK 21, and an Android SDK with platform 36.

```bash
npm install
npm run android:apk
```

The APK file is `iron-circuit-debug.apk` in the repository root.

A ready debug build is in the repo as `iron-circuit-debug.apk`. A fresh build lands at `android/app/build/outputs/apk/debug/app-debug.apk`. Install it on a phone with USB debugging, or with:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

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

The bout runs on the booked minute clock, not a four-act checklist. On top, underneath, or fifty-fifty changes the called spots. Fire builds while you sell. Three connected offense spots pop the building. A cover opens a live count. A botch does not burn the clock.

Live the Life matches are called spots. On top you set up, hit the hot payoff, or feed. Underneath you bump, sell, look for hope, or fire up. The booker still decides the finish. Run the City matches are unchanged.

A new career opens with a how-I-started story from the life you picked. The open program drives the week: the office books the chapter, the locker room says what tonight is for, and the match answers it. A loss can still move the chase. The blowoff leaves an aftermath. An indie night is the drive, the building, the locker room, gorilla, the match, the merch table, and the envelope. Weekdays book less often. Stay home too long and the towns forget you.

Check for updates on the title screen or the Live the Life file. The checker reads `version.json` on GitHub and links the APK when a newer build is out.
