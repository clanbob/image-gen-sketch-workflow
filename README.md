# Image-Gen Sketch Workflow

Draw a rough sketch, send it to an AI image maker, and get a finished reference image back in a chat. Then draw on that image and send it again, round after round, until it is right.

It is built for making reference pictures to model from, with a pen tablet or a mouse.

## What it does

- A sheet of paper with pen, eraser, three line sizes, four colours, undo and redo
- Paste, drop or open an image to start from
- Send the paper with an optional message to **Codex** or **Gemini**
- **Rough or Exact**: tell the AI whether the drawing is a loose idea or must be followed precisely
- **Image or Reference sheet**: one picture, or front, side, back and three-quarter views
- Each new image lands on the paper, ready to mark up
- Chats are saved as folders of images in `Pictures/Sketch Chats`
- Copy any image to the clipboard to paste somewhere else

## What you need

The app does not talk to any AI service itself and holds no keys or sign-ins. It runs command-line tools that you install and sign in to yourself:

| Image maker | Tool it runs | Sign-in |
| --- | --- | --- |
| Codex | [Codex CLI](https://developers.openai.com/codex/cli) (`codex`) | Your ChatGPT account |
| Gemini | Antigravity CLI (`agy`) | Your Google account |

You only need the one you plan to use. The tool has to be on your `PATH`. Image generation counts against that account's usage limits.

## Download

Get the installer from the [Releases](../../releases) page:

- **Windows**: the `.exe` installer
- **macOS**: the `.dmg`

The builds are not code-signed. Windows SmartScreen will warn on first run (More info, then Run anyway). macOS will refuse to open it until you right-click the app and choose Open, or allow it under System Settings, Privacy and Security.

The macOS build is produced by GitHub and has not been run on a Mac by the author.

## Run from source

```
npm install
npm start
```

## Build the installers

```
npm run dist
```

Pushing a tag such as `v0.1.0` runs the workflow in `.github/workflows/release.yml`, which builds both installers and attaches them to a release.

## How it is put together

- `app/index.html`: the whole interface, in one file
- `main.js`: the Electron shell. It reads and writes files, runs the command-line tools and writes to the clipboard
- `preload.js`: the bridge between the page and the shell

The same `app/index.html` also runs as a Claude artifact installed as a desktop app. Inside Electron, a small shim at the top of its script stands in for Claude's desktop API.

## Settings in the code

- `CODEX_MODEL` in `app/index.html` names the model Codex is asked to use. Change it if your account does not offer that model.
- `LIMIT` is how long a run may take before it is stopped (4 minutes).

## Safety notes

- The Gemini route runs Antigravity with its sandbox on and allows it to run commands for that one run, because it cannot save the image file otherwise. Your Antigravity settings are not changed.
- Deleting a chat moves its folder to the Recycle Bin or Trash.

## License

MIT. See [LICENSE](LICENSE).
