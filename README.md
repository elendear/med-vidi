<h1 align="center"><img src="app/icon.svg" width="32" height="32" alt=""> Trace</h1>

<p align="center">
  <strong>Check AI-generated clinical notes against the visit recording and transcript.</strong>
</p>

<p align="center">
  <strong><a href="https://med-vidi.vercel.app/">Live demo</a></strong> ·
  <a href="https://med-vidi.vercel.app/case-study">Interactive case study</a> ·
  <a href="https://med-vidi-storybook.vercel.app/?path=/docs/foundations-overview--docs">Storybook</a> ·
  <a href="docs/demo.md">90-second walkthrough</a>
</p>

<p align="center">
  <a href="#try-the-models">Try the models</a> ·
  <a href="#tech-stack">Tech stack</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#design-system">Design system</a> ·
  <a href="docs/decisions.md">Design decisions</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/alex-dark.png">
  <img src="public/alex.png" width="100%" alt="Trace highlights a draft claim about uninterrupted sleep beside the patient’s conflicting answer at 04:32.">
</picture>

Trace is a prototype for clinicians reviewing follow-up notes in English or Russian. Select a linked statement to hear the relevant part of the visit, read the surrounding conversation and decide what belongs in the note.

> [!IMPORTANT]
> **Use synthetic data only.** Never enter real health information. Trace is an independent portfolio project with no affiliation to MEDvidi. Finalizing a demo note locks it locally. Nothing is signed or sent to a health record.

## Try the models

The [live demo](https://med-vidi.vercel.app/) opens in **Demo AI** with preset responses. You can review all three visits without downloading a model. Choose either model independently when you want to try it.

| Model | How to start | First download |
| --- | --- | --- |
| Qwen3 1.7B | Select **Ask AI → Use local AI**. Once Qwen3 starts, type a question or request a rewrite. | 1.11 GB of weights from Hugging Face plus a 10 MB runtime |
| Whisper Tiny | Open **Recording** in the transcript panel, choose the spoken language and select **Transcribe**. The sample works without a microphone. | About 66 MB from this site |

Try asking “How often does Alex wake up?” and compare the answer with the recording at **04:32**. Both models run on your device. Your questions, audio and transcript stay in the browser. The model host receives file requests only.

Use **Stop** to cancel Qwen3 or **Cancel** to stop transcription. Select **Use demo** to return to preset responses. Reloading starts in Demo AI again. A desktop browser with enough free memory and a reliable connection works best.

Trace checks each Qwen3 block and saves it in the site’s private file system when the browser permits. If you stop the download, the next attempt reuses verified blocks. Whisper uses the browser’s HTTP cache. Private browsing, storage limits and eviction can cause another download. Clearing site data removes both cached weights and saved demo edits.

## One sentence, two different meanings

In Alex’s visit, the draft turns an improvement in falling asleep into a claim about staying asleep. Select **04:32** to hear the difference.

| Source | Example from the demo |
| --- | --- |
| AI draft | Patient sleeps through the night. |
| Patient at **04:32** | “I still wake up twice most nights. Falling asleep is easier, though.” |
| Clinician’s edit | Falling asleep is easier, but the patient still wakes twice most nights. |

At **06:15**, the draft turns “on Fridays” into “five days a week.” This time there’s no warning. A citation can point to the right passage even when the wording is wrong. That’s why clinicians review every statement.

1. **Check the source.** Play the linked excerpt or compare the visit with a dated prior note.
2. **Make a decision.** Accept, edit or exclude the statement. Inspect suggested rewrites before applying them. Use **History** to review or undo changes.
3. **Read the whole note.** Compare the original with the reviewed version, check exclusions and confirm the final text.

<details>
<summary>See the reviewed note and the excluded statement</summary>

![The reviewed note corrects both errors and lists the unsupported coaching claim separately.](public/preview.png)

</details>

## Mobile review

On a phone, the source panel keeps the selected sentence visible above the transcript. Switch between English and Russian at any point. Your edits stay in the language you wrote them in.

<p align="center">
  <a href="public/case-mobile.png"><img src="public/case-mobile.png" width="31%" alt="Mobile case study comparing the draft and the patient’s words"></a>
  <a href="docs/audio/mobile.png"><img src="docs/audio/mobile.png" width="31%" alt="Russian recording panel in dark mode with a waveform and a timestamped annotation"></a>
  <a href="public/drawer.png"><img src="public/drawer.png" width="31%" alt="Mobile transcript playing the patient’s answer at 04:32"></a>
</p>

## Tech stack

The demo uses scripted drafts so you can reproduce the same errors. Optional speech recognition and language models run in the browser.

| Layer | Technologies | Role in Trace |
| --- | --- | --- |
| Application | Next.js 16 App Router, React 19, TypeScript 5.9 | Review workspace, interactive case study and local routes |
| Interface | UI SDK React, CSS Modules, Lucide, Torph | Keyboard navigation, theme tokens, icons and motion |
| Sample drafts | AI SDK 7, Zod 4 | Simulated model responses and schema validation |
| Local writing assistant | Qwen3 1.7B, wllama, WebAssembly | Free-form questions and suggested revisions in a web worker |
| Local transcription | Whisper Tiny, Transformers.js | Timestamped speech recognition in English and Russian |
| Design system | Storybook 11, MDX, Vite 8 | Interactive component guides and review scenarios |
| Verification | Vitest, Playwright, axe-core, ESLint | Review rules, browser workflows, accessibility and linting |

## Run locally

Use Node.js 24 and pnpm 11.25.0. The sample visits work without API keys, model downloads or microphone access.

```sh
pnpm install --frozen-lockfile
pnpm dev -H 127.0.0.1
```

Open the [review workspace](http://127.0.0.1:3000/) and choose a visit. **Reset demo** restores all three visits and keeps your language and appearance settings.

| Visit | What to try |
| --- | --- |
| Alex Morgan | Replay **04:32**, correct the sleep statement and check the unflagged claim at **06:15**. |
| Jamie Lee | Compare the work schedule in the [prior note](public/jamie.png) with the latest conversation. |
| Taylor Reed | Retry a failed draft or write the note manually. |

The [interactive case study](http://127.0.0.1:3000/case-study) runs alongside the workspace. Try [correcting a transcript](http://127.0.0.1:3000/case-study#recording) without changing a visit, or explore the [design audit](http://127.0.0.1:3000/case-study#audit).

### Optional local models

For local development, install either model from the project root and refresh the app. **Demo AI** remains the default. Choose **Use local AI** in the assistant to start Qwen3.

| Command | What it installs | What you can try |
| --- | --- | --- |
| `pnpm model` | [Qwen3 1.7B Q4_K_M](https://huggingface.co/unsloth/Qwen3-1.7B-GGUF) (1.11 GB) | Ask follow-up questions, rewrite a statement or generate a draft. |
| `pnpm speech` | [Whisper Tiny](https://huggingface.co/Xenova/whisper-tiny) and Transformers.js | Transcribe a recording, replay a segment and correct the wording. |

Both installers verify file checksums and store assets in `.models/`. Keep the files local and serve the app on `127.0.0.1`. Trace has no remote inference fallback. Models can omit details or invent claims. Always check the source.

<details>
<summary>Build and test the hosted configuration</summary>

[Vercel](vercel.json) stages verified speech files and the wllama runtime as static assets. The browser requests Qwen3 in 32 MiB ranges from the pinned revision in the [model manifest](features/review/qwen.json). Run `node scripts/model.mjs --manifest` to regenerate the block hashes from a verified model.

To reproduce the hosted build in a POSIX shell, run the following commands. The last command downloads the full model and runs real inference in Chromium.

```sh
node scripts/speech.mjs --hosted
export NEXT_PUBLIC_TRACE_HOSTED=1
pnpm build
pnpm exec playwright test tests/hosted-models.spec.ts
export TRACE_LIVE_MODELS=1
pnpm exec playwright test tests/hosted-models.spec.ts --trace off
```

If you already ran `pnpm model`, set `TRACE_LIVE_MODELS=fixture` instead. The test serves the same weights from disk, then blocks all further model requests to check the cache after a reload.

</details>

<details>
<summary>Record, transcribe and review a fictional visit</summary>

1. Open **Recording** in the transcript panel or **Sources → Recording** on mobile. Try a sample in either language, or select **Record** to request microphone access. Use fictional conversations with everyone’s permission. Keep takes under five minutes.
2. Select **Stop** or close the panel to keep the take. Choose the spoken language and select **Transcribe**. Replay each segment, add annotations or correct the words. **Restore AI text** returns to the first prediction. Trace doesn’t assign speaker roles to new recordings.
3. Choose **Draft from recording → Generate draft**. Use selected excerpts directly or ask Qwen3 to draft from the corrected transcript. Play the linked passages before selecting **Use draft**.
4. Switch between documents with the document picker. The recording gets its own review history and starts with every statement pending. Its linked transcript becomes read-only so the evidence stays stable.

The sample clips shorten pauses. Each timestamp plays only the matching answer in the active language. Select the active time again to stop, or use the return arrow to find the statement.

See the [five assisted workflows](docs/demo.md#five-assisted-workflows) for examples of draft generation, questions, rewrites, clarification and a second review.

</details>

<details>
<summary>How Trace handles data, edits and model responses</summary>

- **Sample visits.** The [server adapter](server/draft.ts) simulates Alex’s draft during prerendering, Jamie’s on first selection and Taylor’s on retry. The demo endpoint accepts only a visit ID and a request UUID. It never receives your edits.
- **Review state.** The [workspace](features/review/Workspace.tsx) handles timeouts and recovery. The [review reducer](domain/review.ts) checks source references, rejects stale responses and locks finalized visits. It keeps original sources, chosen evidence and unsaved edits separate.
- **Local AI.** The [assistant](features/review/collaboration.ts) and [local model adapter](features/review/local.ts) run in the browser. You can stop a request or switch to **Demo AI**. A failed operation leaves the note intact.
- **Storage.** Keep the same host and port to revisit sample edits. Trace uses `trace:v1:review`, `trace:v1:language` and `trace:v1:theme`. If storage fails, the session continues in memory. Edit in one tab because simultaneous edits can conflict.
- **Recordings.** Your audio, transcript, annotations and recording draft stay in tab memory, even after finalization. Reloading, closing the tab or resetting the demo clears them.
- **Appearance.** Trace follows your device theme until you choose one. The workspace shares that choice across tabs on the same origin. Storybook has its own theme preference.

</details>

## Keyboard shortcuts

Press <kbd>Alt</kbd> + <kbd>/</kbd> to open help for the current review step. On macOS, use <kbd>Option</kbd> for <kbd>Alt</kbd>.

<details>
<summary>View all shortcuts</summary>

| Keys | Action |
| --- | --- |
| Alt + / | Open help |
| Alt + ↑ or ↓ | Move to the previous or next statement |
| Alt + N | Jump to the next pending statement |
| Alt + S | Reveal the source of the current statement. Use its timestamp to hear audio. |
| Alt + H | Open history from the document |
| Alt + P | Preview the note or return to review |
| Ctrl + Enter or ⌘ + Enter | Submit the active note editor with normal validation |
| Esc | Dismiss the current dialog |

Shortcuts use the same physical keys in both languages. Text inputs, lists, tabs and dialogs keep their own keyboard controls. You must explicitly accept, exclude or finalize.

[Keyboard walkthrough](https://med-vidi-storybook.vercel.app/?path=/story/review-reviewitem--contextual-help) · [ReviewHelp reference](https://med-vidi-storybook.vercel.app/?path=/docs/components-reviewhelp--docs)

</details>

## Design system

[Open Storybook](https://med-vidi-storybook.vercel.app/?path=/docs/foundations-overview--docs) to explore the design system. Start with **Foundations** for typography, colors and motion. The [component catalog](https://med-vidi-storybook.vercel.app/?path=/docs/review-reviewitem--docs) includes 19 guides and 63 interactive examples.

Try [ReviewItem](https://med-vidi-storybook.vercel.app/?path=/docs/components-reviewitem--docs) to compare a missing source with an unflagged error. Each example has its own state. Changes here leave your [live demo](https://med-vidi.vercel.app/) untouched.

For local development, run `pnpm storybook` and open [Storybook on port 6006](http://127.0.0.1:6006/).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/foundations-dark.png">
  <img src="public/foundations.png" width="100%" alt="Trace design system in Storybook with links to foundations and interactive component guides.">
</picture>

<details>
<summary>Explore components and review scenarios</summary>

- Inspect [color contrast](https://med-vidi-storybook.vercel.app/?path=/docs/foundations-color--docs) in both themes and compare [interaction states](https://med-vidi-storybook.vercel.app/?path=/docs/foundations-interaction-states--docs).
- Try [Recording](https://med-vidi-storybook.vercel.app/?path=/docs/components-recording--docs) and [SourceLink](https://med-vidi-storybook.vercel.app/?path=/docs/components-sourcelink--docs) to see how timestamps control playback.
- Run the [full review story](https://med-vidi-storybook.vercel.app/?path=/story/review-reviewitem--transcript) or inspect the [MDX and React examples](features/system). Storybook uses in-memory examples and Demo AI, so it runs independently of the app server.

</details>

## Verify the project

Run the checks from the project root. Build the production app before running the browser tests.

```sh
pnpm exec playwright install chromium
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm e2e
pnpm build-storybook
node tests/stories.mjs
```

Playwright starts the app on `127.0.0.1:3200` and refreshes screenshots in `public/`. To use an existing server, set `TRACE_URL` to its origin without a trailing slash. The Storybook check serves the static build on a temporary port.

For a separate local inference check, install Qwen3, start the app and run `node tests/local-model.mjs`. To serve a production build on port 3000, stop the development server and run `pnpm start -H 127.0.0.1`.

## Project documentation

[Demo script](docs/demo.md) · [Design decisions](docs/decisions.md) · [Pilot study plan](docs/research.md) · [Heuristic audit in Russian](docs/heuristics-ru.md) · [QA record](docs/qa.md) · [Contributor guide](AGENTS.md)
