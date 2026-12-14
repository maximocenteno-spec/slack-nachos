# Slack N.A.C.H.O.S.

An editable React prototype for building and presenting Slack demos. Includes Presenter, Developer, and Edit views, a message timeline, conversation previews, and playback controls.

## Run locally

Install Node.js 22 or newer and npm, then run these commands from the project folder:

```sh
npm ci
npm run dev
```

Open [the prototype](http://127.0.0.1:5174/#/run). The app uses port **5174**.

- **Sign in:** Open `#/login` for the styled sign-in prototype, or use **Log out** from the sidebar account menu. Company sign-in is simulated; the email-code preview accepts **123456** and sends no email.
- **Presenter:** Run the demo with optional side-by-side conversation preview.
- **Developer:** Inspect messages, workspace actions, and the execution log. The compact playback toolbar keeps Send next and Auto-play/Pause prominent. A full-width lip above the runner holds an editable Preview message number picker that previews valid numbers immediately, a separate Run from here action, and equally sized labeled Undo/Skip controls. The main runner keeps status/message count on the left and full-size Send next/Auto-play controls on the right. Back to current appears when inspecting a different message. Message/update position and status remain visible; the Developer bar omits progress segments. Preview inspects a message without moving playback; Run from here moves playback and sends the chosen message. Skip is disabled when it does not apply. Automatic playback has a short gap between sends; Pause stops after the current send and cancels any remaining automatic gap. Press **P** to switch between Presenter and Developer.
- **Edit:** Edit individual demo and preloaded messages, preview changes, reorder messages, and review edit history.

## Production build

```sh
npm run build
npm run preview
```

The production output is generated in `dist/`. This folder is intentionally excluded from the source archive and Git. Routing uses URL hashes (`#/run` and `#/edit`).

The default configuration expects the site to be served from a domain root. Hosting under a repository subpath, such as a GitHub Pages project URL, requires adjusting asset paths and the Vite base configuration. The repository can be hosted on GitHub without deploying it to GitHub Pages.

## Prototype behavior and saved data

This is a **browser-based simulation**. Sending messages, workspace setup, reset, and other workspace operations do not contact Slack. Profile switching is simulated, not authentication. There is no backend or credential setup required to run this prototype.

The bundled sample is in `src/prototype/seed.json`. Saved scenario edits and profile preferences live in the browser's local storage; playback and edit history are session state. Browser-saved edits are **not included automatically** when copying the source or publishing a repository. To share those edits, use **Demo tools → Export JSON** from Edit, then import that JSON in the other browser. Review exported demo content before adding it to a repository.

The validator failure designs explored during design review are image mockups only; they have not been implemented in the app.

Some message content references remote images, which may depend on their original hosts being available.

## Project structure

| Location | Purpose |
| --- | --- |
| `src/components/layout/` | Sidebar and top banner |
| `src/components/Timeline/` | Presenter and Developer timelines |
| `src/components/Runner/` | Floating playback bar and message execution controls |
| `src/components/pages/RunPage/` | Run view, conversation preview, and Developer inspector |
| `src/referenceEditor/` | Message editor, per-message saves, and edit history |
| `src/prototype/localApi.ts` | Simulated API and browser persistence |
| `src/prototype/seed.json` | Bundled sample demo |
| `src/styles/slack-inspired.css` | Visual refinements and responsive layouts |
| `src/styles/inspector-tabs.css` | Shared Developer/Edit inspector styling |
| `src/i18n/locales/en.json` | Interface copy |
| `public/logo/` | Logo assets; sidebar currently uses `slack-nachos.svg` |
| `shared/rules.ts` | Shared playback rules |

The original styles retain generated selector names in `src/styles/reference.css`; adjacent `*.classes.ts` files map component names to those selectors.

## Put this project in GitHub

1. Extract the ZIP and open the contained project folder.
2. Create an empty GitHub repository.
3. Add the project files to that repository, including hidden files such as `.gitignore` and the `package-lock.json` lockfile.
4. Install dependencies with `npm ci` and run `npm run build` to check a fresh checkout.

The archive excludes `node_modules/`, `dist/`, Git metadata, local environment files, and operating-system files. Do not commit credentials or installed dependencies. No license has been added automatically.

## Implementation notes

Built with React, TypeScript source, Vite, Zustand, React Router, and i18next. Vite transpiles the source for development and production builds. A complete standalone static type-checking setup is not included.

This prototype started from the public frontend assets and source maps of the [original Run reference](https://slack-control-panel-v2-e790a1bf100e.herokuapp.com/#/run) and [Edit reference](https://slackpanel-c-edit-view--986mzv.herokuapp.com/), then was extended with the current UI and local editing behavior. Review upstream asset and branding rights before public redistribution.
