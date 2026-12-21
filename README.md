# Concept Lab

Concept Lab is a physics lab for JEE students. It runs on Android, iOS and the web. You can change one value, watch the motion, compare the measurements and save the setup to try again later.

**How to explain it in 30 seconds**

> Imagine a student who thinks a steeper launch always sends a ball farther. In Concept Lab, they can try two angles and check that prediction. React Native handles the controls, a shared TypeScript file calculates the results, and a canvas draws the motion. The notebook saves experiments on the device first. When the server is available, the app syncs them to SQLite.

[Run the app](#run-the-app) · [Try a demo](#try-a-demo) · [Follow the code](#how-the-app-works) · [Technology guide](#technology-guide) · [File guide](#file-guide) · [Interview questions](#interview-questions) · [Tests and builds](#tests-and-builds)

## Run the app

Open a terminal in the folder containing [package.json](package.json). Use **Node.js 24.3 or newer** with npm. The project also supports Node 22.18 or later in the 22.x series. Check with `node -v`.

### Browser demo

```sh
npm install
npm run demo
```

Open [http://localhost:3000](http://localhost:3000). The first command downloads the packages and prepares the animation. The second builds the web app and starts the notebook server. Press **Ctrl+C** to stop it.

### Phone with Expo Go

After `npm install`, connect your computer and phone to the same trusted Wi-Fi. Use an Expo Go version compatible with **Expo SDK 58**. Two programs run on the computer. Metro delivers the app, and the notebook API lets the app save and retrieve experiments from the server.

| Where | What to do | What it starts |
| --- | --- | --- |
| Terminal 1 | `npm run api` | The notebook API on port 3000. Skip this if the browser demo is already running. |
| Terminal 2 | `npm start -- --go --lan` | Metro, the development server that delivers the app to your phone on port 8090. |
| Phone | Scan the terminal QR code with Expo Go on Android or Camera on iOS. | The lab opens. Tap the cloud icon to check notebook sync. |

For web development, keep the API running and use `npm run web` in the second terminal. Open [http://localhost:8090](http://localhost:8090).

**If the simulation runs but the notebook says Offline**, check [the API health endpoint](http://localhost:3000/api/health) on your computer. It should return `{"status":"ok"}`. The phone normally gets your computer’s address from Metro. If needed, put `EXPO_PUBLIC_API_URL=http://192.168.1.20:3000` in `.env.local`, replace the example IP with your computer’s Wi-Fi address and restart Metro.

**For a demo without a server**, run `npm run offline` and open `artifacts/Concept-Lab-offline.html`. It includes the animation, fonts and app code. The notebook stays in that browser.

## Try a demo

Start in **Projectile Motion** and choose **Theory → Load example**. Leave the speed at 25 m/s and Earth gravity at 9.81 m/s². Change only the launch angle.

| Launch angle | Range | Maximum height | Flight time |
| --- | ---: | ---: | ---: |
| 30° | 55.17 m | 7.96 m | 2.55 s |
| 45° | 63.71 m | 15.93 m | 3.60 s |
| 60° | 55.17 m | 23.89 m | 4.41 s |

**Why do 30° and 60° land at the same distance?** At 60° the ball moves forward more slowly but stays in the air longer. Those effects balance. The model assumes level ground and ignores air resistance.

Turn on **Velocity vectors** and drag the timeline to the top of the arc. The arrow points horizontally because the vertical speed has reached zero. Use the result cards to compare distances. The drawing scales to fit the screen, so the grid is only a visual guide.

Tap the simulation title to try the other experiments. **Period** means the time for one full cycle.

| Experiment | Controls | Results | Try this after loading the example |
| --- | --- | --- | --- |
| Simple Pendulum | Release angle, length, gravity | Period, peak speed, vertical drop | Change the length from 1 m to 4 m. At 10°, the period doubles from 2.01 s to 4.02 s. |
| Spring Oscillator | Amplitude, stiffness, mass | Period, peak speed, energy | Change the amplitude from 1 m to 2 m. Energy rises from 10 J to 40 J. The period stays at 1.99 s. |

The planet menu sets gravity to **9.81 m/s² on Earth**, **1.62 on the Moon** or **3.71 on Mars** for the projectile and pendulum. The spring moves horizontally on a frictionless surface, so changing planets only changes its background.

## How the app works

```text
                       ┌─ Results → calculate() → numbers on screen
Slider → App setup ────┤
                       └─ Stage → WebView or iframe → canvas animation
                            ↑                              │
                            └────── playback progress ─────┘

Save → local notebook → pending changes → Node.js API → SQLite
             ↑                                  │
             └────── updated notebook ──────────┘
```

### From opening the app to moving a slider

1. **Start the app.** [index.ts](index.ts) registers `App` with Expo. [App.tsx](App.tsx) loads the fonts, opens Projectile Motion on Earth and starts loading the notebook.
2. **Keep the settings together.** The `Lab` component stores the current settings in a React state value called `setup`. In the projectile example below, the three numbers mean angle, speed and gravity, in that order.

   ```json
   {
     "mode": "projectile",
     "planet": "earth",
     "values": [30, 25, 9.81],
     "path": true,
     "vectors": false,
     "grid": false
   }
   ```

3. **Move the slider.** [Slider.tsx](src/components/Slider.tsx) rounds the input to an allowed step. [Parameters.tsx](src/components/Parameters.tsx) copies the values, changes the angle and sends the new setup to `App.tsx`. The order of the three numbers comes from the selected experiment’s `fields` in [model.ts](src/lab/model.ts).
4. **Update the numbers.** The `Results` component calls `calculate(setup)` and shows three values rounded to two decimal places. These calculations run on the device.
5. **Update the picture.** [Stage.tsx](src/components/Stage.tsx) sends the new settings to [engine.ts](scene/engine.ts). The engine calls the same `calculate()` function and draws the object at its current position. Once the lab loads, you can keep experimenting even if the server goes offline.

### How playback works

A **WebView** is a small browser inside the phone app. An **iframe** is an embedded page in the web app. Both load the same local HTML. It contains a **canvas**, the drawing area where the animation runs. The app and the animation exchange small messages.

| Message | Direction | Meaning |
| --- | --- | --- |
| `ready` | Scene → app | The scene is ready to receive the current position and settings. |
| `configure` | App → scene | Apply the setup, playback speed, play state and whether the scene is active. |
| `seek` | App → scene | Jump to a point in the motion. A fraction of `0.5` means halfway through. |
| `progress` | Scene → app | Move the timeline and update the time label. |

The animation uses `requestAnimationFrame` to draw each frame. Playback loops after one flight or cycle. Dragging the timeline pauses it. You can watch at 0.25×, 0.5×, 1× or 2×. Opening a dialog or putting the app in the background suspends the animation.

**Restart** plays the current settings from the beginning. **Reset** restores the selected experiment’s defaults on Earth. **Load example** applies the values in the theory challenge.

### From saving an experiment to replaying it

1. **Save.** Choose **Save experiment**, enter a name and tap **Save to notebook**. [useNotebook.ts](src/notebook/useNotebook.ts) creates a `Snapshot` containing an ID, creation time, name and setup. It leaves out the playback position and speed. The app recalculates results on replay.
2. **Store locally.** [store.ts](src/notebook/store.ts) adds the snapshot to `entries` and its ID to `pending`. The app writes the notebook to AsyncStorage, the device’s local storage, before it tries to sync.
3. **Sync.** The app sends `POST /api/sync` with two lists. `put` contains new snapshots and `remove` contains deleted IDs. Sending both lists empty fetches the current server notebook.
4. **Write to SQLite.** [server.mjs](server/server.mjs) checks the notebook key and validates the data. It applies the changes in one transaction, meaning the whole batch succeeds or gets rolled back. It returns the remaining experiments, newest first.
5. **Handle the reply.** `acknowledge()` clears the changes covered by that request while keeping newer saves and deletions. This matters if you save a second experiment while the first request is still running.
6. **Replay or delete.** Tap an entry in **Notebook** to load its setup and play from the beginning. Confirming **Delete** removes it locally and queues its ID for the next sync.

**Try it offline.** In the server-backed demo, open the cloud icon, enable **Work offline**, save a Moon experiment and reload the page. Open **Notebook** to replay it. Turn **Work offline** off and watch the pending count drop to zero after a successful sync.

| Cloud status | What it means |
| --- | --- |
| Loading, Syncing or Synced | The app is reading local data, contacting the server or has finished syncing. |
| Local only | You chose **Work offline** or this build has no API configured. |
| Offline | The network request failed or timed out. Changes stay queued. |
| Sync error | The server returned an error or the app rejected the returned entries. You can use **Sync now** to retry. |
| Storage error | The app could not read, validate or write the local notebook. Check device storage before saving again. |

**Notebook ownership.** Each installation or browser storage area gets a random key. The app stores it with the notebook and sends it in the `Authorization` header during sync. The server uses a SHA-256 hash of the key to identify the notebook. An Expo CLI login is separate from the notebook. If you clear local app data, you can lose access to saved entries. There is no account recovery or cross-device login. Keep sensitive data out of this demo.

## Technology guide

| Technology | What it does here |
| --- | --- |
| React 19 and TypeScript | React updates screens when settings change. TypeScript checks the shapes of settings, saved experiments and messages during development. |
| React Native 0.88, React Native Web and React DOM | Provide buttons, text, layouts and other controls across phones and browsers. |
| Expo SDK 58, Expo Go and Metro | Expo provides mobile features. Expo Go runs the project on a phone. Metro packages and serves code during development. `@expo/metro-runtime` supports running that code in the browser. |
| HTML Canvas 2D and JavaScript | Draw the scenery, objects, motion paths, grid and velocity arrows. The project implements its own physics formulas. |
| `react-native-webview` and browser iframe | Host the same animation on mobile and web. |
| AsyncStorage, `expo-crypto` and `expo-constants` | Save the local notebook, generate random keys and IDs, and read Expo’s development host address. |
| Fetch, Node.js HTTP and SQLite | Fetch sends JSON. Node’s built-in `node:http` handles requests and `node:sqlite` stores experiments in a file. |
| Expo Font, Plus Jakarta Sans, Lucide and React Native SVG | Load the typeface and display icons, the logo and planet symbols. |
| Expo Haptics, Expo Status Bar and Safe Area Context | Give taps feedback on phones, style the status bar and keep controls clear of screen cutouts. |
| npm, esbuild and Prettier | Install dependencies and run scripts, bundle the canvas code and format source files. |
| Node test runner and Playwright | Check calculations and API behavior, then exercise the app in Chromium. |

## File guide

Each link opens the file that owns that part of the project. For an interview, start with `App.tsx`, `model.ts`, `Stage.tsx` and `useNotebook.ts`.

### Screens and controls

| File | What to look for |
| --- | --- |
| [index.ts](index.ts) | `registerRootComponent(App)` starts the app through Expo. |
| [App.tsx](App.tsx) | `Lab` owns the settings, responsive layout and dialogs. `load()` starts a setup, `changeWorld()` applies a planet and `save()` passes the setup to the notebook. |
| [src/components/Parameters.tsx](src/components/Parameters.tsx) | `Parameters` builds the three sliders and display switches. `Results` renders the measurement cards. |
| [src/components/Slider.tsx](src/components/Slider.tsx) | Converts a touch position or web range input to a value. Handles limits, step size and accessibility actions. |
| [src/components/Stage.tsx](src/components/Stage.tsx) | `Stage` handles play, seek, speed, app visibility and scene reload. `Timeline` shows progress. `World` draws planet icons. |
| [src/components/ui.tsx](src/components/ui.tsx) | Shared colors, text, logo, buttons, switches, pop-up panels, tap feedback and entry animations. |
| [src/components/icons.ts](src/components/icons.ts) | Exports the individual Lucide icons used by the app. |

### Physics and drawing

| File | What to look for |
| --- | --- |
| [src/lab/model.ts](src/lab/model.ts) | `labs` and `planets` hold the defaults, limits, formulas and challenges. `calculate()` computes results. `isSetup()` and `isSnapshot()` check incoming data. |
| [src/lab/protocol.ts](src/lab/protocol.ts) | Defines the message types. `parseNotice()` checks messages coming back from the scene. |
| [src/lab/Surface.tsx](src/lab/Surface.tsx) | Phone WebView, local HTML, message delivery, navigation restrictions and failure callbacks. |
| [src/lab/Surface.web.tsx](src/lab/Surface.web.tsx) | Web iframe with restricted permissions. Checks that messages come from the expected frame. |
| [scene/engine.ts](scene/engine.ts) | `receive()` reads commands, `animate()` advances time and `paint()` calls `projectile()`, `pendulum()` or `spring()` to draw the next frame. |
| [scene/landscape.ts](scene/landscape.ts) | Draws the planet background on a separate canvas so it can be reused across frames. |
| [scripts/scene.mjs](scripts/scene.mjs) | Uses esbuild to package the engine and its imports into HTML with a canvas and a content security policy. |
| [src/generated/scene.ts](src/generated/scene.ts) | Generated HTML string loaded by both surfaces. Edit the source in `scene/` or `src/lab/model.ts` and run `npm run scene` to refresh it while Metro is running. |

### Notebook and server

| File | What to look for |
| --- | --- |
| [src/notebook/useNotebook.ts](src/notebook/useNotebook.ts) | Loads and saves local data, chooses the API URL, tracks sync status, times out requests and schedules retries. |
| [src/notebook/store.ts](src/notebook/store.ts) | `add()` and `discard()` change entries. `batchFor()` selects changes to send. `acknowledge()` merges the reply. |
| [server/start.mjs](server/start.mjs) | Starts the server. `PORT` defaults to `3000` and `DB_FILE` defaults to `notebook.sqlite`. The `--web` flag also serves `dist/`. |
| [server/server.mjs](server/server.mjs) | `makeServer()` creates the experiments table, handles `GET /api/health` and `POST /api/sync`, checks requests and serves web files. |

### Configuration and builds

| File | What it controls |
| --- | --- |
| [package.json](package.json) and [package-lock.json](package-lock.json) | Commands, supported Node versions, dependencies and the exact package versions installed by npm. |
| [app.json](app.json) | Expo app name, platform identifiers, orientation, [app icon](icon.png) and [web icon](public/mark.png). The [SVG mark](public/mark.svg) is also in `public/`. |
| [tsconfig.json](tsconfig.json) | Strict TypeScript checks for the app, shared code and scene. |
| [scripts/offline.mjs](scripts/offline.mjs) | Packs the exported web app, fonts, icon and license text into a single HTML file. |
| [.gitignore](.gitignore) | Excludes installed packages, environment files, local databases, builds and test output from Git. |
| [INTERVIEW.md](INTERVIEW.md) | A timed 90-second demo and extra questions to rehearse. |

## Interview questions

For answers you can say aloud, follow the [technical interview walkthrough](INTERVIEW.md#questions-to-rehearse). It traces a slider change, a paused animation and a save that loses its server reply.

### Design and React

**Try explaining one action.** Drag the launch angle from 30° to 60°. React remembers the new angle, the cards show a longer flight and the canvas draws a higher arc. [See how the slider, React state and Expo work together](INTERVIEW.md#react-and-expo).

**1. How is the project divided?**

React Native owns the screens and controls. The physics model calculates the numbers. The canvas draws the motion. The notebook handles storage and talks to a small Node.js server. You can demonstrate the first three parts even while the server is down, once the app has loaded.

**2. Why use a WebView for the animation?**

The phone and browser can run the same drawing code. That keeps the three experiments consistent across platforms. The trade-off is extra memory, startup time and a need to pass messages between the controls and the scene.

**3. Which React hooks do you use, and why?**

- `useState` holds values that change the screen, such as the selected experiment and play state.
- `useRef` remembers the scene connection and latest position without redrawing the whole screen on each update.
- `useEffect` starts and cleans up work such as event listeners, storage writes and network requests.
- `useCallback` keeps the same message handlers between renders. This helps React skip unnecessary updates to the embedded scene.

**4. What happens when someone drags a slider quickly?**

`Stage` keeps the latest settings and cancels an older scheduled update when a newer one arrives. The scene draws its own frames and reports progress about ten times a second during normal playback. Only the timeline needs to update for each progress report.

**5. What happens if the animation fails to load?**

`Stage.tsx` waits up to eight seconds for `ready`. If that times out or the surface reports a failure, the user can tap **Reload scene**. When the new scene is ready, the app sends the last known position and current settings.

### Physics and validation

**Try pausing halfway.** A `seek` message with `fraction` set to `0.5` tells the drawing code to show the midpoint. For a 3.60-second flight, that means 1.80 seconds. [See how the controls talk to the canvas](INTERVIEW.md#animation-and-physics).

**6. How are the projectile results calculated?**

`calculate()` splits launch speed into horizontal speed `vx` and initial vertical speed `vy`. With gravity `g`, flight time is `2 × vy / g`, range is `vx × flight time` and maximum height is `vy² / (2 × g)`. The engine uses elapsed time to locate the ball along that path.

**7. Why can the pendulum take longer than the formula in Theory predicts?**

The displayed formula `T ≈ 2π√(L/g)` works best for small swings. For wider swings, `model.ts` uses a correction based on the release angle. The engine prepares a table of angles so it can quickly show the bob at any point, even when you drag the timeline backwards.

**8. Why does doubling the spring amplitude quadruple energy?**

Energy is `½ × stiffness × amplitude²`. Doubling the amplitude multiplies its square by four. The period `T = 2π√(mass/stiffness)` stays the same because amplitude does not appear in that formula.

**9. Why validate data when the app already uses TypeScript?**

TypeScript checks the code during development. Stored JSON, network replies and messages arrive while the app is running. `isSetup()` checks the mode, planet, switches and slider limits. `isSnapshot()` also checks the ID, name and timestamp. `parseNotice()` rejects invalid progress values outside 0 to 1.

### Storage and reliability

**Try a follow-up question.** What if you save experiment B and delete A while the server is still replying about A? [Walk through the late reply step by step](INTERVIEW.md#saving-and-syncing).

**10. Why use both AsyncStorage and SQLite?**

AsyncStorage lets the user reopen saved experiments without a connection. SQLite gives the server a persistent copy and lets it apply a batch of changes together. The server uses a single database file, which keeps the demo easy to run.

**11. What if the server saves an experiment but the reply never arrives?**

The device keeps the save pending and retries with the same ID. SQLite uses `(owner, id)` as its primary key and ignores a duplicate insert. Repeating the same request has the same effect as sending it once. This is called **idempotency**.

**12. How does the app recover from a network failure?**

A request times out after 4.8 seconds. The first retry waits 2.5 seconds, then 5, then 10, up to 60 seconds. This increasing delay is called **exponential backoff**. The user can also tap **Sync now**.

**13. How do you prevent one bad save from corrupting the notebook?**

The API checks the whole request before writing. It accepts up to 256 KiB and 400 changes per request. Experiment names can have up to 64 characters. If a batch would leave more than 200 experiments in the notebook, SQLite rolls back the batch and the API returns HTTP 409.

### Extending the project

The [testing and performance examples](INTERVIEW.md#testing-and-trade-offs) explain what the tests prove, what bundle size measures and what still needs a real device.

**14. What would you change before launching this for a school?**

Add student accounts, account recovery, protected credential storage, HTTPS, request limits and a way to resolve changes made on different devices. Test memory use and frame times on real phones before making performance claims.

**15. How would you add a fourth simulation?**

Start in `model.ts` with the mode, controls, theory, example and calculations. Add the drawing function in `engine.ts` and call it from `paint()`. Update the icons, results and planet behavior in `App.tsx` and `Parameters.tsx`. The current design expects three inputs and three results. A different count would also require changes to the types, validation and layout. Rebuild the scene and add model and browser tests.

## Tests and builds

| Command | What it checks or produces |
| --- | --- |
| `npm run check` | Regenerates the scene and runs the TypeScript checker. |
| `npm test` | Runs [model.test.mjs](tests/model.test.mjs) for physics, messages and offline changes, plus [api.test.mjs](tests/api.test.mjs) for notebook isolation, duplicate saves, deletes and rollback. |
| `npm run build:web` | Exports the website into `dist/`. |
| `npm run serve` | Serves an existing `dist/` build and the API together. |
| `npm run test:ui` | Runs [lab.spec.mjs](tests/lab.spec.mjs) in Chromium to check playback, switching experiments, resizing, offline replay and retrying failed saves. |
| `npm run build:native` | Creates iOS and Android Hermes bundles in `artifacts/native/`. Installing a standalone app requires a separate signed build. |
| `npx expo-doctor` | Checks Expo configuration and dependency compatibility. |
| `npm run format` | Rewrites the source files listed in the Prettier script with consistent formatting. |

**Before the first browser test**, run `npm run build:web` and `npx playwright install chromium`. If Chromium is already installed, you can set `CHROMIUM_PATH` to its executable. [playwright.config.mjs](playwright.config.mjs) starts a separate server on port 3911 with an in-memory database. The browser tests simulate the phone message interface. Check touch controls, rotation and backgrounding on a real phone as well.

For a timed rehearsal, follow the [90-second interview walkthrough](INTERVIEW.md#a-90-second-demo).
