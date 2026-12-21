# Concept Lab

Concept Lab is an interactive physics lab for JEE students on **Android, iOS and the web**. Launch a projectile, swing a pendulum or stretch a spring. Change one value at a time, pause the motion and save experiments to compare later.

[Run the app](#run-the-app) · [Screenshots](#screenshots) · [Try a demo](#try-a-demo) · [How it works](#how-the-app-works) · [Technology](#technology-guide) · [File guide](#file-guide) · [Tests and builds](#tests-and-builds)

## Screenshots

[![Projectile Motion on Earth paused at the top of a 45° launch, with the trajectory, playback controls, sliders and three result cards visible](docs/screenshots/projectile-earth.png)](docs/screenshots/projectile-earth.png)

**Projectile Motion on Earth.** At 25 m/s and 45°, the ball reaches its highest point after 1.80 s. The cards below the scene show the full range of 63.71 m, maximum height of 15.93 m and flight time of 3.60 s.

| Simple Pendulum · Moon | Spring Oscillator · Mars |
| --- | --- |
| [![Pendulum on the Moon with a dashed swing path and an arrow pointing in the direction of motion](docs/screenshots/pendulum-moon.png)](docs/screenshots/pendulum-moon.png) | [![Horizontal spring on Mars with a moving cart, velocity arrow and energy reading](docs/screenshots/spring-mars.png)](docs/screenshots/spring-mars.png) |
| A 2 m pendulum released at 35° takes **7.15 s** to complete a swing cycle on the Moon. The same setup takes **2.90 s** on Earth. | With a 2 kg mass and a stiffness of 20 N/m, one cycle takes **1.99 s**. Switching planets changes the scenery while the horizontal motion stays the same. |

### Mobile layout

The four screenshots below show the offline web app at **414 × 896**. Select any screenshot to open the full-resolution image.

| 1. Adjust | 2. Explore | 3. Save | 4. Replay |
| :---: | :---: | :---: | :---: |
| [![Mobile layout with launch controls and measurement cards beneath the animation](docs/screenshots/mobile-controls.png)](docs/screenshots/mobile-controls.png) | [![Theory panel with the range formula and a challenge comparing two angles](docs/screenshots/mobile-theory.png)](docs/screenshots/mobile-theory.png) | [![Save experiment dialog for the 60° high arc at 25 m/s](docs/screenshots/mobile-save.png)](docs/screenshots/mobile-save.png) | [![Local notebook with the 30° and 60° launches saved for comparison](docs/screenshots/mobile-notebook.png)](docs/screenshots/mobile-notebook.png) |

Tap the **simulation title** to switch experiments, the **book** to open Theory and the **bookmark** to save the current setup. Open **Notebook** in the top bar and select a saved experiment to replay it.

## Run the app

Open a terminal in the folder containing [package.json](package.json). Use **Node.js 24.3 or newer** with npm. The project also supports Node 22.18 or later in the 22.x series. Check with `node -v`. Node includes the SQLite support this project uses.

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

### Offline demo

Run `npm run offline` and open `artifacts/Concept-Lab-offline.html` in a browser. The file contains the animation, fonts and app code. It works without a server and keeps saved experiments in that browser. Copying the HTML file to another device gives you a fresh notebook.

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| Node cannot load `node:sqlite` | Run `node -v` in the terminal that starts the server and switch to a supported Node version. |
| Port 3000 is already in use | Open [the health endpoint](http://localhost:3000/api/health). If the Concept Lab demo is already running, reuse its API. |
| Expo Go cannot open the QR code | Check that both devices share a Wi-Fi network, Metro is running on port 8090 and Expo Go supports SDK 58. |
| The animation works but the notebook says **Offline** | Check for `{"status":"ok"}` at the health endpoint. The phone normally gets your computer’s address from Metro. To override it, set `EXPO_PUBLIC_API_URL=http://192.168.1.20:3000` in `.env.local` using your computer’s actual Wi-Fi address and restart Metro. |
| The animation still shows an old change | Run `npm run scene` for an active Metro session. Rebuild the web or offline demo if you are viewing an exported copy. |

## Try a demo

Recreate the two entries in the [mobile notebook screenshot](docs/screenshots/mobile-notebook.png).

1. Start in **Projectile Motion** and choose **Theory → Load example**. Save it as **Low arc · 30°**.
2. Change only the launch angle to **60°**. Keep the initial speed at 25 m/s and gravity at 9.81 m/s². Save this setup as **High arc · 60°**.
3. Open **Notebook** and replay each entry. Compare both with the default **45°** launch by pressing **Reset**.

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

The animation uses `requestAnimationFrame` to draw each frame. It reuses the scenery until the planet or screen size changes. During playback, the scene reports progress to the timeline about ten times per second, independently of how often it draws.

Playback loops after one flight or cycle. Dragging the timeline pauses it. You can watch at 0.25×, 0.5×, 1× or 2×. Opening a dialog or putting the app in the background suspends the animation.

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

### Notebook API

| Request | Purpose | Successful response |
| --- | --- | --- |
| `GET /api/health` | Check whether the server is reachable. | `{"status":"ok"}` |
| `POST /api/sync` | Send changes or fetch the current notebook. Include `Content-Type: application/json` and `Authorization: Bearer <notebook-key>`. | A JSON object with an `entries` array, newest first. |

**Retries.** If a reply gets lost, the app keeps the change pending. The next request uses the same experiment ID. The database allows one row per notebook and experiment ID, so a retry cannot create a duplicate. Requests time out after 4.8 seconds. Retry delays start at 2.5 seconds and double up to a maximum of 60 seconds.

**Limits.** Each notebook holds up to 200 experiments. Names can contain up to 64 characters. The API accepts at most 400 changes and 256 KiB per request. If a batch would overflow the notebook, the server rolls it back and returns HTTP 409.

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

To follow one change from the screen to the simulation, start with [App.tsx](App.tsx), then read [model.ts](src/lab/model.ts) and [Stage.tsx](src/components/Stage.tsx). For saving and replay, start with [useNotebook.ts](src/notebook/useNotebook.ts).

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
