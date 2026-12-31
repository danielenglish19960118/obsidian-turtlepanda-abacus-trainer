# TurtlePanda Abacus Trainer

Interactive 13-rod soroban in your sidebar: click beads (upper = 5, lower = 1 each), watch the live value, run 8 timed drill levels (+ − × ÷), and practice flash anzan. Fully offline, no account, no ads.

![TurtlePanda Abacus Trainer](images/cover.png)

## Features
- Clickable 13-rod soroban with live value readout
- 8 drill levels from 1-digit addition to mixed timed practice, with score and elapsed time
- Flash anzan sequences
- Built for mental-math speed practice, including pre-med / timed-exam style calculation drills

## Installation

### From the Obsidian Community Plugins directory
1. Open **Settings → Community plugins** and turn off **Restricted mode** if it is on.
2. Click **Browse**, search for this plugin by name, then click **Install** and **Enable**.

### Manual installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest GitHub Release of this repository.
2. Create the folder `<your-vault>/.obsidian/plugins/turtlepanda-abacus-trainer/` and put the three files in it.
3. Restart Obsidian (or reload plugins), then enable the plugin under **Settings → Community plugins**.

### Build from source
```bash
npm install
npm run build   # bundles src/main.ts to main.js with esbuild
npm test        # engine tests (obsidian module stubbed)
```
Release assets are built and attested by GitHub Actions (`.github/workflows/release.yml`) using GitHub artifact attestations, so you can verify provenance with `gh attestation verify`.

## Usage

1. Click the **calculator ribbon icon**, or run the command **TurtlePanda Abacus Trainer: Open TurtlePanda Abacus Trainer**, to open the sidebar.
2. Click beads on the 13-rod soroban: the upper bead counts 5, each lower bead counts 1. Clicking a lower bead sets that many beads on the rod; clicking the topmost set bead again clears back. The live **Value** readout shows the number on the board (rightmost rod = ones).
3. Pick a drill level (Level 1: 1-digit addition … Level 8: mixed timed), click **New question**, type your answer, and click **Check**. Your score and elapsed time are shown after each answer.
4. Click **Flash anzan** to watch three numbers flash on the board (900 ms each), then enter their sum and click **Check**.

## Privacy
Fully offline. The plugin makes no network requests, needs no account or API key, and stores no data outside your vault. Text you audit never leaves your device.

## Limits
Practice tool only — no exam, admission, or score guarantee. The full TurtlePanda Abacus Trainer (12 bilingual lessons, offline app) is Personal US$99 / Family-Classroom US$199 / Institution US$499 one-time: https://danielverse87.gumroad.com/l/turtlepanda-abacus-trainer

Support: danielenglish19960118@gmail.com
