# HydroAI Water Check (React)

A playful web app that lets anyone check water quality with the HydroAI neural network.
The ANN runs **inside the browser** (weights are exported from the notebook to `src/hydroai_model.json`), so there is no server, no API key and nothing a user types leaves their device.

## Run it
```
npm install
npm run dev        # http://localhost:5173
npm test           # checks the JavaScript model against the Python predictions
node test/batch.test.mjs   # checks the batch-upload logic
npm run build      # produces dist/index.html (one self-contained file)
```

## Deploy for free
Upload `dist/index.html` to any static host: Netlify Drop (drag and drop the file), GitHub Pages, Vercel, or Cloudflare Pages.

## Update the model
Re-run the notebook (`HydroAI_Pipeline.ipynb`); it writes `outputs/web/hydroai_model.json`. Copy that file to `src/hydroai_model.json`, run `npm test`, then `npm run build`.

## Structure
- `src/engine.js`  WQI formula + ANN forward pass + validation (no dependencies)
- `src/params.js`  plain-language text, slider scales, presets
- `src/components` Droppy mascot, gauge, input cards, result panel
- `src/pages`      Check, Learn, India, Batch, About
- `src/batch.js`   CSV parsing, column detection, row scoring, export (tested by `test/batch.test.mjs`)
- `src/usage.js`   CPCB best-use classes A to E and the drinking verdict (checked against Python by `node test/usage.test.mjs`)
- `src/sound.js`  synthesized sound effects and the mute setting
- `src/card.js`    draws the shareable PNG result card on a canvas


## Features
- Can you use this water?: CPCB best-use classes (drinking after disinfection, bathing, drinking after full treatment, fish and wildlife, farming and cooling) with reasons for every fail
- Feature tiles under the title jump to every option; a "Go deeper" area holds What if (own panel), Droppy's thinking and the result card with live preview
- Check water: sliders or typed numbers, live Droppy faces on every input, bubble burst when the water becomes healthy
- What if: change one measurement and see the score move, with a quick-wins list
- Save result card: downloads a 1080 x 1350 PNG (Share button where the device supports it)
- Batch: upload a CSV, columns are detected by name, download the scored CSV (nothing leaves the browser)
- Sound effects: Droppy makes a different synthesized sound for each mood change (Web Audio, no audio files). Header button mutes; the choice is remembered
- First-time tour (replay with the Take the tour button)
