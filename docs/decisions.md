# Review design decisions

## Before implementation

A clinician finishing a follow-up needs to check meaning, retain useful facts and take responsibility for the result. We hypothesize that a statement linked to the exact conversation turn and an adjacent editor will reduce retained errors at comparable review time. Highlighting a few risks could make other mistakes harder to notice. These are assumptions for a pilot. No interviews have been conducted.

- Which details do clinicians check first, and does document order help?
- When is one quote insufficient? Observe requests for surrounding turns and previous notes.
- When does repeated review interrupt reading or add unnecessary work?
- Which actions must stay with the clinician? For this prototype every inclusion, correction, omission and final decision requires an explicit action.

A continuous editor makes rewriting and reading across sentences easy. It leaves source lookup and tracking unchecked text to the reviewer. Statement review preserves original links and decisions but can fragment the note. Use statement review with a continuous reading preview. Count decisions only. Allow jumping past warnings and deliberately leave one inaccurate linked statement unflagged.

## Reuse and boundaries

VisitQueue, EvidenceTabs and ConfirmDecision wrap UI SDK selection and focus behavior. ReviewItem, SourceLink, DecisionBar and EvidencePanel share original evidence IDs. ReviewProgress and ChangeHistory consume the same state as preview. Use native modal dialogs for long reading surfaces, an accessible progress element and a reduced-motion alternative for Torph. Keep draft edits separate from committed versions. Only the local model adapter generates text. No clinical inference.

The public [MEDvidi homepage](https://medvidi.com/) is a visual reference. The supplied palette, density, layout and behavior are independent design choices. No access to private clinical workflows is assumed.

## Assisted review

Maintain separate ownership for source data, generated text and decisions. The original fixture intentionally contains misses. Local generation selects non-question turns in these synthetic scripts, binds their identifiers in code, retains Jamie’s dated conflict and asks a local model for the wording. A draft replacement requires the original untouched review snapshot. Approved suggestions require matching revision and source. History records approval and supports undo. Manual input remains separate from committed wording.

The assistant uses transient question context only within the open sheet. The model receives the relevant source, the current statement for questions and the most recent exchange for follow-ups. A transcript check uses the complete synthetic visit. Rules about timing, quantities and selected phrases run independently of the model. The absence of a warning provides no guarantee. Do not treat either result as clinical validation. The synthetic review pilot remains independent of these assisted tasks.

## Case study review

During the anti-ui-slop review the first viewport identified the topic but left the central mistake inside a scaled screenshot. The new opening keeps the patient's 04:32 quote in place while the reader switches between the seeded draft and a proposed edit. This comparison is illustrative and cannot modify a visit. The preview omits the duplicate toolbar to keep the live appearance controls unambiguous. The preview opens a keyboard-accessible viewer in place. The mobile opening uses the full drawer screenshot.

The narrative explains why reviewing statements adds effort and how continuous preview addresses that cost. The unflagged 06:15 generalization makes the risk of over-relying on warnings visible. The dated Jamie example ties source selection to reusable components. The final section separates automated workflow checks from a proposed counterbalanced study and explains what would trigger a rethink of warning prominence.

The polish and operate passes added a visual index of three excerpts, a diagram of the two editor layouts, and an interactive example for each review task. The case waveform comes from bundled synthetic audio. Playback starts on request and never accesses the microphone. The examples switch between scripted states without accessing the demo's review state. A pair of workweeks makes the discrepancy at 06:15 visible without relying on color. The four planned task orders use the two visits described in the pilot protocol.

The [public Storybook](https://med-vidi-storybook.vercel.app/) runs as a separate static Vercel project. Its root directory is `.storybook`. The [catalog configuration](../.storybook/vercel.json) builds from the shared repository and publishes only `.storybook/site`. The [Next.js project](../vercel.json) keeps the workspace, interactive case study and model setup on the main domain. For local development, Storybook uses port 6006.

## Local speech review

The six sample recordings have shorter pauses than the scripted visits. For each language, an explicit source ID maps the original visit time to a measured interval in the corresponding WAV. A click on a draft citation opens the evidence and plays only that interval. A separate arrow still returns to the statement. Within a review only one excerpt plays at a time.

Recognized speech has its own clock. Each segment receives a source ID scoped to the visit and recording. The end is bounded by the next onset and the recording duration. Whisper can miss the wording or boundary, so the reviewer can correct text before generation. Capture cannot establish who spoke. These documents use the heading Conversation and neutral speaker labels. For a new recording, the assistant uses the selected transcript, with no access to the sample visit's prior notes or suggested wording. The generator skips question turns when statements are available. Qwen3 rewrites individual turns. In excerpt mode the wording is copied from the recognized or corrected source.

A preview with playable citations precedes confirmation. Using a draft freezes that transcript for comparison, creates a separate review, and leaves each statement pending. The original review remains available through the document picker. Recording reviews and their history stay in the audio session. Only the original review goes to local storage.

MediaRecorder starts only on an explicit action. Closing capture stops the tracks. A dedicated worker runs the local recognition model and can be terminated. No audio or recognized text is sent to the server or persisted in browser storage. A shared layout holds the tab's in-memory takes and language and theme choices across case navigation. The shared provider also avoids returning to the OS theme when persistent storage is blocked.

## Controls and alerts

UI SDK Select owns keyboard navigation, popup dismissal and selection. The shared SelectField reserves an inset for its chevron and allows the full label to wrap in the popup. Recording stays attached to the workspace or its parent dialog as the source column collapses.

Use orange to request a judgment about wording or conflicting dates. Reserve red for an operation that failed or a decision the current evidence prevents, including a statement with no source. The error concerns the workflow or the available evidence. It does not indicate clinical severity. Keep the claim itself in normal text, and keep source highlights separate from warnings.

## Help during review

The question mark opens a shared sheet with a first paragraph derived from the review state. Errors, an unfinished edit and preview blockers take priority over generic advice. The assistant does not generate help text. The drawer and the editor never commit a decision merely because a user opened advice or selected a source.

Use physical Alt key combinations in the workspace so English and Russian layouts share positions. A single listener reads the latest commands. Inputs, composition, other modifier combinations, dialogs and composite widgets keep control of their keys. The editor uses the same validated form submission for Ctrl or Command + Enter and Save. Consequential actions stay explicit. See [the audit](heuristics-ru.md) and [the command reference](../README.md#keyboard-shortcuts).

## Case study motion

Keep 04:32 visible through the transcript correction and the draft. The evidence diagram, workweek and waveform use native scroll timelines. The audit notice keeps the added words highlighted at all times. The header marks the visible chapter using aria-current without rewriting history or moving keyboard focus. Avoid timers or forced scroll positions. The [motion timeline](case/motion.md) records which parts move and which stay still. The header uses sticky positioning with a matching anchor offset. With reduced motion or without scroll timeline support the final evidence remains visible.

## Assistant motion and focus

A completed generation stage records model progress only. The review counter changes on a committed decision. A request exposes Stop until completion. The new response arrives as one group, while errors appear immediately. Previous questions follow the current answer to preserve the location of prompt controls. See the [interaction review](interaction-motion.md) for timings, keyboard behaviour and captures.

## Hosted browser models

Start each workspace in Demo AI. Loading a model requires a separate action. Show the size and origin before the download. Selecting Qwen3 starts a cancellable download and switches the assistant only after the engine loads. The same request identity guards progress, success and failure. Loading a model never commits an edit or a review decision.

Vercel builds verify Whisper assets before serving them as versioned static files. Increment the asset path version when changing any file. The browser requests fixed byte ranges of the pinned Qwen3 file from Hugging Face without credentials or a referrer. Check each range against the manifest before caching it and check it again on reuse. Storage restrictions may prevent reuse. Only public model files go in the separate browser asset cache. Review storage, transcripts, microphone audio and prompts stay out of it.

The local development path keeps both installers and loopback checks. Storybook uses preset responses. Neither mode sends a prompt to a remote model.
