# Trace verification record

Windows · Node 24.24.0 · pnpm 11.25.0 · Google Chrome 158.0.8127.109 and Chromium 161.0.8219.4 via Playwright. Checked the development app, the production app, Storybook dev and the static story build on loopback. Screenshots are actual browser captures.

| Command | Result |
|---|---|
| pnpm install --lockfile-only --frozen-lockfile | Passed using the existing lock |
| pnpm lint | Passed with no diagnostics |
| pnpm typecheck | Passed in strict mode |
| pnpm test | 22/22 Vitest tests passed |
| pnpm build | Passed with four static app pages and three dynamic API handlers |
| pnpm e2e with TRACE_CHROME=1 | 58/58 production browser tests passed in installed Google Chrome |
| pnpm build-storybook | Passed with bundler warnings below |
| node tests/stories.mjs | All 27 documentation pages and 21 story canvases opened successfully, including Open source → Edit → Save → Undo |

## Visual and interaction review

- [1440 × 900](../public/alex.png) and [1280 × 800](../public/alex-1280.png) show the complete 04:32 quote with context, the selected draft sentence and zero reviews. At 1280 the last transcript turn requires scrolling. Checked [dated sources](../public/jamie.png), [final preview](../public/preview.png), [390 × 844 drawer](../public/drawer.png) and [mobile case](../public/case-mobile.png).
- Inspected focus targets while sending Tab, arrows, Enter and Escape through Chromium. Listbox browsing leaves selection unchanged until activation. Edit moves focus to the textarea. The confirmation opens on Cancel. Escape returns to the trigger. A keyboard-only script completed both corrections, both accepts, exclusion, preview, comparison, confirmation and history. Repeated the scenario with pointer input.
- Checked a 1,000-character input at 320 × 680 and 720 × 450 CSS pixels, the latter matching the layout space of 1440 × 900 at 200%. Checked a long transcript in a 320 px drawer. Tested reduced motion using browser emulation. The editor uses 16 px text and a 2 px high-contrast focus outline. The action row reported no animation under reduced motion.
- Axe WCAG A/AA tags returned no violations on the initial visit, mobile source dialog and case study. Manual assessment used browser screenshots and Playwright key events. Native browser zoom controls, physical mobile keyboards, screen readers, Firefox and Safari were not tested. No WCAG conformance claim.
- Alex produced exactly three patient-report statements plus one follow-up. Checked that missing evidence cannot be accepted, empty notes cannot be finalized and uncommitted changes stay out of preview. Checked Jamie’s dated choice, Taylor’s retry and independent manual path, delayed responses after reset and manual entry, reloading, storage failure, corrupted JSON and preservation of an unrelated storage key.
- Browser tests rejected third-party requests and failed on console errors or unhandled page errors. No violations in the final production run. Static story tests also blocked external requests. The initial prerender did not contain Taylor’s fallback draft. Unit cases exercise malformed model JSON, invalid links, consent, version history, stale IDs, empty results and repeated finalization.

## Findings and retests

| Priority | Observed failure | Change and evidence |
|---|---|---|
| High | On a double click, Stop could appear directly under the pointer and cancel the retry. | Keep the disabled retry control first and place Stop after it. The double-click test checks for the generated note. |
| High | Importing the overlay module from the case page broke its server render. | Separated Brand from client primitives. Production navigation and return passed. |
| Medium | Reverse links omitted the visible time in their accessible names. | Included time and link index when applicable. Repeated axe on desktop and drawer. |
| Medium | History could lose return focus when its dialog unmounted. | Close in layout cleanup. Keyboard and pointer tests now assert focus on History. |
| Medium | Multiple live story previews competed for focus on the Docs page. | Render a separate component reference and run play tests in individual canvases. Checked the static reference, the play sequence and dev manager. |
| Low | Component names wrapped inside words in the reference. | Widened the first column and contained narrow overflow. Rechecked a 1280 px capture. |
| Low | The desktop image was unreadable on a small case page. | Use the mobile source view on small screens. Inspected the new capture. |

Storybook emitted nonblocking warnings about module-level directives and chunks over 500 kB. In this environment the dev manager also reported an unavailable runtime registry, no Git change detection and a browser CSS deprecation warning. The development and static canvases rendered. The pilot has not been run. There was no clinical validation or deployment.

## Design system review

The updated static Storybook was built with pnpm build-storybook. Running node tests/stories.mjs against that build opened all 27 docs pages and 21 full-workspace stories in Google Chrome. The documentation set contains an overview, six Foundations topics, nineteen component guides and an index. The test checks link targets, exercises every variant selector and reset, and checks for page overflow at 320 CSS px. No external requests or browser errors were observed in the isolated runs.

- Checked the [manager screenshot](../public/foundations.png) at 1440 × 900. Followed Overview → Color → Component index → ReviewItem through the manager. Checked the mobile guide at 390 × 844 and inspected the portfolio case image.
- Verified token search, the contrast sample, custom typography input, gap selection, icon filtering, replay, decision state changes, edit and undo, reverse links, tab search, queue navigation, preview blocking and finalization, sheet dismissal and confirmation. The clipboard test verifies the exact CSS string with a browser stub to preserve the system clipboard. OS clipboard integration was not tested.
- All 63 example variants were selected at narrow width. Tested the initial content of each guide with axe inside the main region using WCAG A and AA tags. Corrected the copy button labels and let entrance transitions finish before checking contrast. No remaining automated violations in these scans. Individual alternate states and overlays did not each receive a separate axe scan.
- Moved ordering to Storybook 11 storySorts after the preview settings left Brand above Foundations. Verified the default landing URL and the first static entry. The existing Storybook bundler and development warnings noted above remain nonblocking.
- Reran lint, typecheck, pnpm test (18/18), pnpm build and pnpm e2e (24/24) after the catalog and case changes. That run used bundled Chromium.

## Bilingual assistance

- Verified the pinned 1.7B Q4_K_M model checksum with pnpm model. Ran node tests/local-model.mjs against the production server on loopback. Exercised a custom question and follow-up, instruction-based rewrite, five-statement second review, candidate generation and a Russian dated clarification with approval. The test checks request origins, methods and a marker in the question. It does not evaluate factual correctness in general.
- Observed two important model failures during iteration. A worked example leaked a fact into unrelated sentences, and a previous prompt produced unsupported numerical certainty in Jamie’s shift description. Removed the worked example, constrained the source selection and added checks for unsupported numbers and selected phrases before direct application. The last run preserved both sleep details, Friday and last Monday. Other unsupported claims can still pass. Always compare the quote manually.
- Verified preset mode separately with Playwright, including Stop, replacement, discard, retry, undo, recovery, conflict binding, unflagged accepted claims and exclusions. Tested a mobile language change during editing, reload, navigation to the translated case and selection of the fifth scenario. Checked the assistant comparison with axe. Inspected both [Russian desktop](../public/alex-ru.png) and [mobile evidence](../public/drawer-ru.png).
- The static catalog covers the five AI stories and a separate Russian story. The assistant documentation exercises a full question → rewrite → apply path. The language example uses isolated storage. The production smoke check requires a separate local weights installation. No cloud model, patient data or clinical users were involved.

## Appearance checks

The appearance preference was exercised with Chromium’s device emulation, an explicit keyboard change, language switching during an unfinished edit, reload, case navigation and blocked storage. The dark source drawer, acceptance dialog, assistant diff, initial review and case were scanned with axe. Checked the responsive header from 320 to 1440 CSS pixels. The Storybook test repeats initial documentation scans in dark mode. It also checks the isolated switch example, live contrast values and a theme change during editing.

| Rendered foreground and surface | Light | Dark |
| --- | ---: | ---: |
| Document text | 16.29 | 13.92 |
| Selected statement and timestamp | 14.40 | 10.87 |
| Review warning on linked statement | 5.88 | 7.20 |
| Missing source on neutral selection | 5.81 | 5.92 |
| Failure on selected visit | 5.62 | 5.80 |
| Warning in AI findings | 6.08 | 7.56 |
| Blocked AI change | 6.09 | 6.45 |
| Supporting text on selection | 5.91 | 6.07 |
| Evidence rule on blue | 5.14 | 6.52 |
| Visit name on sage | 13.47 | 10.72 |
| Visit status on sage | 5.53 | 5.99 |
| Visit rule on sage | 4.94 | 6.33 |
| Primary preview action | 8.77 | 8.77 |
| Primary action on hover | 9.53 | 9.53 |
| Save status | 6.69 | 7.77 |
| Control edge on selection | 3.49 | 4.09 |
| Focus on selected statement | 15.84 | 12.73 |
| Focus on selected visit | 14.82 | 12.55 |

The initial review screen has one yellow action. A Playwright test checks the preview background and scans visible text, backgrounds and border accents in light and dark modes. Sage identifies the selected visit. The active statement and matching transcript line share a blue fill, leading rule and timestamp. A statement with no source keeps a neutral highlight. Tested neutral hover and manual keyboard navigation, source changes, missing evidence and source drawer highlights in both themes. The warning has a symbol and text. Removed words have a strikethrough and insertions use heavier type under an explicit suggestion label.

Ratios use sRGB relative luminance, rounded to two decimals. Browser measurements cover the selected statement, warning, timestamp, supporting text, preview and save status. Other pairs use the corresponding CSS tokens. A transition initially changed the filled button background after its label switched, briefly losing contrast. The theme change now updates both together. The action row keeps its small positional entrance without a fade. Visual references include the [Russian workspace](../public/alex-ru-dark.png), [source drawer](../public/drawer-dark.png), [conflicting evidence](../public/jamie-dark.png) and [Foundations](../public/foundations-dark.png).

## Audit follow-up

- Tested approval through the assistant and through an unchanged manual edit after reload. Both paths preserve the source, approval and history action. Changing the wording records a clinician revision of an AI suggestion. Vitest covers undo, cancellation, stale versions, mismatched source choices and attempts to save unchanged blocked text.
- On the Assistant, AITools and LanguageSwitch pages, tested both Open source and the 04:32 timestamp. The matching quote and Accept must be visible together. The catalog checks 26 docs entries and 20 stories.
- Inspected the review header in Russian at 15 widths from 320 to 1440 px, and the suggestion sheet in both themes. At 390 px the case presents live text for the dated comparison and interaction states. Full captures remain accessible by link.
- The separate local Qwen3 run passed all five interaction paths. This verifies the workflow on synthetic examples. It does not evaluate clinical accuracy.

## Chrome dialog audit

Used the [Chrome Modern Web Guidance on light dismiss](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/light-dismiss-a-dialog) for non-destructive reading surfaces. Checked the pre-fix state on Chrome 158. Clicking the backdrop left the assistant, history and source panel open. A 390 px drawer occupied the viewport, leaving no touch target outside it. Pressing the selected visit again left the queue open. An outside tap on the nested reset confirmation moved focus to the parent dialog.

- Sheet now uses native light dismissal with a bounds-based fallback. Tested an outside press, both directions of text-selection dragging, an inside click, the close control and Escape. The fallback test removes the native feature from a test page, so this is not coverage of a separate legacy browser.
- Checked source, visit, history and question surfaces in Russian at 320, 390, 480 and 810 px. Verified that the selected visit returns to its document, the shaded strip is tappable, focus returns to the opener and an unfinished note survives closing an overlay.
- UI SDK confirmation dialogs require explicit confirmation. An outside press preserves focus in the alert. Escape cancels the alert before the underlying queue. Dismissing an AI panel abandons the current request without applying a result.
- Checked the Sheet example in the Storybook preview. Wheel input over the backdrop left the underlying page in place. The standalone preview and app now have tab icons. The Storybook manager still reports a third-party CSS deprecation warning in Chrome.
- Reproduce in PowerShell with `$env:TRACE_CHROME=1`, then run `pnpm build`, `pnpm e2e`, `pnpm build-storybook` and `node tests/stories.mjs`. Leave the variable unset to use bundled Chromium. Touch tests use emulation, not physical phones.

## Portfolio case and appearance regression

- Reproduced a light screenshot remaining visible after the case had switched to dark mode by delaying the dark PNG response in Chrome. Both responsive variants now share the same reserved space. CSS based on the root appearance displays just one, even before React starts. The browser requests both images for the current viewport to make subsequent switches immediate. A slow request can temporarily show a loading message.
- In the production build, held the dark image request, checked the previous image was hidden, verified stable image height, switched rapidly and reloaded. Confirmed theme synchronization between a real case tab and a real demo tab. Simulated a missed storage event with a persisted pageshow event. Also checked navigation back from the demo in development.
- Delayed application scripts with a saved dark preference and a light device setting. Previously the first frame showed a moon on a dark page and an empty illustration. Confirmed the selected screenshot, icon, accessible name and one early toggle before allowing React to start. Checked that the choice persisted and the next click switched once.
- Inspected [the opening](case/case-en.png), [the revision in dark mode](case/case-ru-dark.png) and [the Russian mobile layout](case/case-ru-mobile.png). Checked widths between 320 and 1440 px, keyboard comparison and all five scenario controls. Exercised [scenario results and reset](case/review-ru.png) and checked [the unflagged discrepancy](case/week-ru.png). The viewer uses the shared Sheet, with native Escape, focus restoration, outside press and two zoom levels. The development Storybook link opened Foundations Overview. The production version lists the local command.
- Chrome 158 passed all 34 Playwright tests including the existing axe checks. Lint, strict TypeScript, 18 domain tests, both builds and the static Storybook browser checks passed. These checks cover prototype behavior on synthetic visits. No pilot data has been collected.

## Recording and navigation

- Tested the round trip from workspace to case with both OS appearances, manual preferences opposite to the OS, and storage enabled or blocked. Theme and language remain stable. The selected visit has 0 px corner radius and the active tab has a 2 px underline.
- Verified synthetic audio playback and timestamped annotations on [desktop](audio/desktop.png) and [mobile](audio/mobile.png). Annotations survive in-app navigation and remain outside the saved review. Axe reported no violations on the tested recording dialog. At 320 px a denied microphone request leaves the player usable.
- Used Chrome's virtual microphone and the synthetic English clip to exercise capture, stop, playback, local recognition, editing, restoring the model output, switching to Russian and deleting the take. The test detected no outbound POST or HTTPS requests. No physical microphone or patient data was used.
- Ran `pnpm speech` to verify local runtime and model checksums. Ran Whisper on both synthetic languages. Russian recognition produced several incorrect words, and adjacent turns may be combined. Verify wording with playback. The automated test only exercises model inference with speech assets installed.
- Production Chrome passed all 38 tests, including the four recording and navigation regressions. All 20 domain tests passed. Lint, TypeScript, both builds and the 25 documentation and 20 story checks passed.

## Select controls and feedback colors

- Checked all three audio selectors in installed Chrome 158. Verified the chevron has at least 10 CSS px of space to the edge, selection updates the actual playback rate, long items stay readable, and Escape closes the popup without dismissing the recording. Arrow navigation, Enter, outside click, keyboard focus return and an axe scan of an open popup passed.
- Reproduced an invisible blocking recording dialog when a desktop view narrowed below 900 px. Kept the dialog mounted outside the collapsible column. Tested resizing while a popup was open and while capturing synthetic input on Chrome's virtual microphone. Selected another clip, switched back and replayed the take.
- Checked EN and RU workspaces and case at widths from 320 to 1440 px, including 390, 768, 900, 1024 and 1200 px. Fixed right-edge overflow on the narrow AI and playback toolbars and the mobile case illustration's aspect ratio. Checked the [desktop list](audio/select.png), [narrow clip list](audio/select-mobile.png) and [long option](audio/long-option.png).
- Orange identifies review prompts or conflicting evidence. A missing source blocks direct acceptance and is red, as are generation failures, invalid edits and blocked model suggestions. Verified semantic colors on both themes and preserved a neutral document with sage navigation, blue linked evidence and a single yellow primary action.
- Passed 39 production browser tests and 20 domain tests. The static Storybook run covered 26 documentation pages and 20 stories. Additional UI checks used emulated viewports in Chrome, with no physical device or cross-engine checks.

## Playback and recording drafts

- Checked [04:32 in Russian](audio/excerpt-ru.png) and English in Chrome. The draft and the source show a stop button during the same excerpt. Automated checks covered playback offsets and duration, stopping, switching languages, unavailable audio and retry, and previous notes with no sound.
- Used Chrome's virtual microphone with synthetic English and Russian voices and ran local Whisper Tiny and Qwen3. Whisper misheard “стало” as “стола”. Corrected it before generation, inspected the [proposal](audio/proposal-ru.png), then opened the [separate draft](audio/draft-ru.png). The corrected segment still played the original sound at 00:13. Models can still misquote or combine turns. No physical microphone was tested.
- Checked the [mobile source panel](audio/source-mobile.png) and [document picker](audio/documents-ru.png). An unfinished edit survived navigation to the case and back within the tab. Tested switching documents and removing a take with a draft. Removing it keeps the recording dialog open.
- Passed 41 production Chrome tests, 22 unit tests, lint, strict type checking, both builds and the static Storybook checks. The browser test for a new take uses the excerpt option for reproducible output. The live Qwen3 checks were separate.

## Heuristic audit, contextual help and keyboard checks

[Review all ten heuristics, findings and open research questions](heuristics-ru.md). The expert review used fictional visits. The separate pilot remains pending.

- Chrome 158 passed all 47 production scenarios. All 22 domain tests passed. Type checking, lint, Next build and static Storybook build succeeded. The static catalog checked 27 documentation pages, 63 example states and 21 stories including ReviewHelp. The component guide covers five help states. The full-screen story opens the same drawer as the app and verifies keyboard navigation on dismissal.
- Verified light and dark screenshots for [English help](audit/help-en.png), [Russian help](audit/help-ru.png) and the [mobile conflict](audit/help-mobile.png). A dedicated axe scan covered the open help dialog with both disclosures expanded. Checked focus return, preview and navigation with Alt, editor validation with Ctrl + Enter, search isolation, confirmation blocking and a 320 px viewport. No physical Mac, screen reader or real mobile hardware was used.
- Verified that changing statements stops the previous excerpt. Tested selection feedback and language transitions with and without reduced motion. The three SourceLink states had identical heights at each width tested (320, 390, 490, 600, 980 px).
- Error text is #FF7666 in dark and #BC2013 in light. Inline, heading and display icon sizes follow 16, 24 and 32 px. Fields and primary actions have an 8 px radius. Dialogs use 16 px. Visit and evidence selection surfaces retain straight edges.

## Interactive case study

The production run includes two new cases in tests/case-study.spec.ts. Checked shared playback from the timeline and draft, a keyboard correction, navigation in both directions, cancellation on language switch and the absence of model requests, POSTs or writes to the visit review key. The recording walkthrough uses a synthetic clip and a prepared draft. It does not evaluate model accuracy.

At 320 CSS pixels with dark mode and reduced motion, opened all ten audit findings using Enter and advanced to the draft. No horizontal overflow or violations from the tested axe WCAG A/AA tags. Reviewed the English and Russian page layouts from 320 to 1440 pixels. These are interface checks. The proposed pilot has no participant results.

[Correction and timed annotation](case/audio-ru-dark.png) · [Draft linked to 04:32](case/draft-en.png) · [Audit and reset comparison](case/audit-ru.png) · [Mobile audit](case/audit-ru-mobile.png)

## Case study motion and pinned navigation

Verified anchor clearance at widths of 320, 390, 768, 1080, 1081 and 1433 CSS pixels. After reserving room for translated text, the Russian recording action retained its exact vertical position across all three stages at 320, 390 and 421 pixels. Verified rapid scenario switches, immediate Back, keyboard focus recovery and playback priority. See [motion timeline and frames](case/motion.md).

Two new Playwright checks cover the sticky header, keyboard reversals, scroll direction and reduced motion. The existing theme audit now waits only for finite animations on the document clock. A scroll timeline can pause indefinitely while the user reads. The accessibility scans still run with the page in its actual scroll position.

## Active section and motion review

On the production build in Chrome, verified all seven chapters in both directions at 1433 and 320 CSS pixels, direct entry at 04:32, keyboard navigation, Back, a clear introduction with no selected chapter, and the final section at the end of the document. Scrolling preserved focus and the URL. The narrow navigation strip kept the current link visible. Manually inspected both themes across widths from 320 to 1433 pixels.

Recorded the correction, draft and immediate reversal with the Chrome animation clock slowed to 0.32×. Compared the [before](case/reversal-before.jpg) and [after](case/reversal-after.jpg) frames. Verified that Enter triggers no time-based animation in either the recording steps or the scenario list. See the [review](case/motion.md) for timings.

## Workspace motion and AI handoffs

Added five browser cases for fixed generation steps at 320px, cancellation, keyboard and pointer input, reduced motion, review progress with undo and repeated questions. Used the preset engine for deterministic outcomes. Separately verified that a local Qwen3 request hands focus to Stop and returns it to the selected question on cancellation. Ran Whisper against the synthetic sample. Focus went to Cancel during processing, back to Transcribe after cancellation and to the transcript heading on success.

Reviewed the drawer, step change, revision and Apply sequence with a 0.4× Chrome animation clock. Confirmed one 200ms drawer entrance, 160ms check and response transitions and a 180ms progress fill. See [timings, findings and screenshots](interaction-motion.md). Type checking, ESLint, 22 unit tests, the production build and 58 Chrome tests passed. Rebuilt Storybook and checked all 27 documentation pages and 21 stories including dark documentation. The build still reports the chunk size warning.

## GitHub README

Rendered the [README](../README.md) locally with PowerShell Markdown and inspected it in Chromium at 980 px in light mode and 375 px in dark mode. All seven images loaded in each view. The workspace and Storybook screenshots switched with the theme. Neither viewport had page-wide horizontal overflow. Checked relative file paths, navigation anchors and Storybook links against the local files, headings and story index. GitHub’s hosted rendering remains unverified.

ESLint, type checking, 22 Vitest tests, the production build and 58 Playwright tests passed. Storybook built with bundler warnings. The static check passed for 27 documentation pages and 21 stories, including the dark documentation checks. Restored the original public screenshots after the browser tests and verified their hashes.

## Hosted Qwen3 and Whisper

Ran a local production build with the same hosted flag and static assets as Vercel. ESLint, TypeScript, 24 Vitest tests and 59 Playwright tests passed. Storybook built with existing chunk size and module directive warnings. The static check passed for 27 documentation pages and 22 stories, including the default demo interaction and dark documentation.

In Chromium, the hosted build opened in Demo AI. Whisper transcribed the synthetic English clip. Qwen3 loaded from the pinned Hugging Face ranges and answered a typed question. The initial Cache Storage implementation missed blocks after reload. Switched to the origin-private file system and repeated the test with the same verified GGUF served from disk. All 34 blocks persisted. After reload, Demo AI was selected and Qwen3 started again with further weight requests blocked.

The [hosted tests](../tests/hosted-models.spec.ts) also cover a 360 px viewport, keyboard cancellation, focus return, malformed downloads and recovery with a preset response. The [unit tests](../domain/model.test.ts) exercise partial downloads, cancellation, corrupt cached blocks and unavailable storage. These checks cover model operation and data flow. They do not establish clinical accuracy.

### Public demo on Vercel

Tested [med-vidi.vercel.app](https://med-vidi.vercel.app/) at commit `e1b935f` in a fresh Chromium 161.0.8219.4 context. The production page returned HTTP 200 and started in Demo AI with zero model requests. Both models used the public assets. No local fixtures or microphone input were used.

- Whisper Tiny produced editable, timestamped English and Russian transcripts from the synthetic samples. The English sleep excerpt matched the source. Russian recognition included errors such as “стола” for “стало” and “по пятницу” for “по пятницам”.
- Qwen3 fetched 34 ranges from Hugging Face and saved 1,107,409,472 bytes. The first startup took about 93 seconds on this connection. The English answer identified the unsupported claim about uninterrupted sleep.
- After reload, Demo AI was selected again. With weight downloads blocked, Qwen3 restarted in about four seconds and answered a Russian question without attempting another download. It changed “почти каждую ночь” to “каждую ночь”. The source check preserved the qualifier.
- Observed only GET requests to the demo origin, Hugging Face and its file CDN. No page errors occurred. The checks cover this desktop browser and these two samples.

### Public Storybook

The static build passed all 27 documentation pages and 22 stories, including dark documentation. Checked the ten distinct Storybook destinations in the README and walkthrough against the generated index. In a fresh Chromium session, the [overview](https://med-vidi-storybook.vercel.app/?path=/docs/foundations-overview--docs), [ReviewItem guide](https://med-vidi-storybook.vercel.app/?path=/docs/components-reviewitem--docs) and [transcript story](https://med-vidi-storybook.vercel.app/?path=/story/review-reviewitem--transcript) opened without sign-in. Vercel published the catalog from `.storybook/site` under the separate `med-vidi-storybook` project.
