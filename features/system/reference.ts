import type { Part } from "./Page";
export const reference: Record<
  Part,
  {
    lead: string;
    options: string[];
    tryIt: string;
    rule: string;
    avoid: string;
    keys: string;
    props: [string, string, string][];
    example: string;
    related: Part[];
    file: string;
  }
> = {
  ReviewHelp: {
    lead: "Offer a next step for the current review state. Keep keyboard commands and recording limits available without interrupting the first visit.",
    options: [
      "Wording",
      "Missing evidence",
      "Conflict",
      "Failed draft",
      "Preview",
    ],
    tryIt:
      "Open Help and shortcuts. Compare the advice across states. Try the shortcuts in the full Review workspace below.",
    rule: "Read the current decision, evidence and preview status. Opening help must leave the statement and its review status unchanged.",
    avoid:
      "Capturing typing, taking keys from a dialog or approving a clinical decision with a shortcut.",
    keys: "Alt + / opens help in the workspace. Escape returns focus. Use Alt + ↑ or ↓ to move between statements, Alt + N for the next unchecked one and Alt + S for evidence. Ctrl or ⌘ + Enter submits the editor through its usual validation.",
    props: [
      [
        "review, claim",
        "Review, Claim?",
        "Current document and active statement",
      ],
      ["preview, recording", "boolean", "Explain the current review stage"],
      ["ai, audio", "boolean", "Show available assistance and data handling"],
      [
        "commands",
        "Commands?",
        "Only the full workspace registers Alt shortcuts",
      ],
      ["onOpen", "() => void", "Stop the active audio excerpt"],
    ],
    example:
      "<ReviewHelp review={review} claim={active} commands={commands} ai audio />",
    related: ["ReviewItem", "SourceLink", "Recording", "Sheet"],
    file: "features/review/ReviewHelp.tsx",
  },
  SelectField: {
    lead: "Choose an audio clip, playback speed or spoken language from a named list. The field shows the current value and a chevron.",
    options: ["Language", "Playback speed", "Long clip name", "Disabled"],
    tryIt:
      "Open the menu, move with the arrow keys and press Enter. Reopen it and press Escape to keep your choice. Try a long recording name at narrow width.",
    rule: "Use the UI SDK Select for a single choice. Reserve space for the chevron even when the value is truncated. Show the full option and mark the selection with a check.",
    avoid:
      "Putting another button inside an option or using a shorter touch target for the compact version.",
    keys: "Space opens the list. Arrow keys move the highlight. Enter selects. Escape dismisses the list and returns focus to the trigger.",
    props: [
      ["label", "string", "Accessible name"],
      [
        "items",
        "{ value, label }[]",
        "Stable identifiers and readable options",
      ],
      ["value", "string", "Selected identifier"],
      ["onChange", "(value: string) => void", "Commit a selection"],
      ["disabled", "boolean", "Prevent interaction during capture"],
      ["compact", "boolean", "Quiet playback control with an end-aligned menu"],
    ],
    example:
      '<SelectField label="Spoken language" items={languages} value={language} onChange={setLanguage} />',
    related: ["Recording", "Sheet", "LanguageSwitch"],
    file: "ui/SelectField.tsx",
  },
  Recording: {
    lead: "Listen to a visit clip and attach a note to a precise moment. After checking a transcript, open a separate draft linked to the recorded turns.",
    options: ["Alex", "Jamie"],
    tryIt:
      "Open Recording, play a sample, pause, then add an annotation. Select its timestamp to replay the clip. The app adds microphone capture, Whisper transcription and a draft preview with playable evidence.",
    rule: "Ask for the microphone only on Record. Keep each take isolated. Allow corrections to generated text and identify temporary storage.",
    avoid:
      "Treating an unverified transcript as evidence or attaching annotations to the wrong take.",
    keys: "Use Space to activate Play and arrow keys on the timeline to seek. Enter adds an annotation. Escape closes the viewer.",
    props: [
      ["visitId", "string", "Synthetic visit identifier"],
      [
        "sampleOnly",
        "boolean",
        "Playback and annotation without microphone or model",
      ],
      ["readOnly", "boolean", "Prevent changes to a finalized visit"],
    ],
    example: '<Recording visitId="alex" sampleOnly />',
    related: ["SelectField", "EvidencePanel", "Sheet"],
    file: "features/review/Recording.tsx",
  },
  Assistant: {
    lead: "Compare a suggestion with its source. History distinguishes approval from a clinician’s rewrite, even when both pass through the editor.",
    options: ["Ask", "Rewrite", "Clarify", "Generate", "Second review"],
    tryIt:
      "Launch the example and compare the suggested text with the original. Apply or discard it. In Clarify, select one dated source first.",
    rule: "Separate model responses from source checks. Keep the exact quote, time and speaker visible. A new draft can replace an untouched sample only.",
    avoid:
      "Writing a response straight into the note, resolving conflicts automatically or treating the absence of warnings as verification.",
    keys: "Tab to the launcher. Arrow keys select a source. Focus moves to Stop while the request runs, then to the result. Stopping returns focus to the request control. Escape closes the panel and cancels pending work.",
    props: [
      ["task", "Task", "Initial operation"],
      [
        "visit, r, c",
        "Visit, Review, Claim?",
        "Visible evidence and current statement",
      ],
      [
        "local, available",
        "boolean",
        "Distinguish local inference from preset examples",
      ],
      ["setLocal", "(enabled: boolean) → void", "Explicit mode change"],
      [
        "send, replaceDraft",
        "Dispatch, (draft: unknown) → void",
        "Revision-checked decisions and validated draft replacement",
      ],
      ["go, close", "callbacks", "Return to a row or dismiss without changes"],
    ],
    example:
      "<Assistant task={task} visit={visit} r={review} c={claim} local={local} available={available} setLocal={setLocal} send={send} replaceDraft={replace} go={go} close={close} />",
    related: ["AITools", "ReviewItem", "ChangeHistory"],
    file: "features/review/Assistant.tsx",
  },
  AITools: {
    lead: "Document actions apply to a visit. Inline tools act on one statement.",
    options: ["Document", "Statement", "Conflict", "No source", "Preview"],
    tryIt:
      "Compare the actions available with a missing source and a dated conflict. Open a tool to inspect exactly what AI receives.",
    rule: "Only show rewrite when evidence exists. Offer a second review of saved statements, including unflagged ones. Leave finalized records read-only.",
    avoid:
      "Hiding a required decision behind a model action or using an approval mark for a machine suggestion.",
    keys: "Tab through available actions and press Enter to open a dialog.",
    props: [
      ["r, c", "Review, Claim?", "Omit the claim for document actions"],
      [
        "open",
        "(task: Task) → void",
        "Open the assistant with a specific operation",
      ],
      [
        "local, preview",
        "boolean, boolean?",
        "Show model mode and suppress generation in preview",
      ],
    ],
    example: "<AITools r={review} c={claim} local={local} open={assist} />",
    related: ["Assistant", "DecisionBar", "Preview"],
    file: "features/review/Assistant.tsx",
  },
  ThemeSwitch: {
    lead: "Change the reading surface without interrupting an edit. Evidence, pending warnings and decisions keep their meaning in either appearance.",
    options: ["Dark", "Light"],
    tryIt:
      "Switch the example to the other theme. The button in the page header changes the whole catalog. This example only affects its own sample.",
    rule: "Use the device setting on first visit, then honor the saved choice. Read the semantic roles from Foundations for current colors and contrast.",
    avoid:
      "Inverting screenshots or relying on color alone to convey approval. Preserve labels, source links and decision icons.",
    keys: "Tab to the moon or sun. Enter or Space changes appearance. The accessible name describes the next action.",
    props: [
      ["dark", "boolean?", "Selected appearance for a controlled sample"],
      [
        "onChange",
        "(dark: boolean) → void",
        "Keep controlled updates local to the example. Omit both props to change the document.",
      ],
    ],
    example: "<ThemeSwitch />",
    related: ["LanguageSwitch", "ReviewItem", "Assistant"],
    file: "ui/ThemeSwitch.tsx",
  },
  LanguageSwitch: {
    lead: "Switch between English and Russian without translating clinician input or changing decisions. Sample evidence and labels share a locale.",
    options: ["Evidence", "Decision"],
    tryIt:
      "Choose RU and compare the source, date and decision labels. Return to EN. This example does not persist the language.",
    rule: "Keep the user’s wording intact. Announce the selected language and use local date formatting.",
    avoid:
      "Using flags for languages or replacing user-authored text with a translation.",
    keys: "Use Tab to reach either language. Enter or Space changes the pressed state.",
    props: [
      [
        "Language.persist",
        "boolean",
        "Store the locale on this device. Disable for isolated examples.",
      ],
    ],
    example: "<Language persist={false}><LanguageSwitch /></Language>",
    related: ["SourceLink", "ReviewItem"],
    file: "ui/language.tsx",
  },
  ReviewItem: {
    lead: "Keep the proposed wording, evidence and decision together. Blue identifies a link to a source. The statement stays pending until the clinician acts.",
    options: ["Wording", "Unflagged", "Missing source", "Conflict", "Excluded"],
    tryIt:
      "Open 04:32, edit the sentence and save. Undo restores the previous decision.",
    rule: "Preserve the original text and source IDs through every revision.",
    avoid:
      "Treating a linked statement as verified. A source may be relevant even when the wording is wrong.",
    keys: "Tab to the sentence or time. Enter opens evidence. Edit moves focus to the textarea.",
    props: [
      ["c", "Claim", "Statement, flags and decision"],
      ["visit", "Visit", "Source registry for this patient"],
      ["active", "boolean", "Show the inline controls"],
      ["open", "(source?: Source) → void", "Open evidence explicitly"],
      ["send", "Dispatch", "Send an action to review"],
      ["undo", "boolean", "Expose the latest reversible action"],
      [
        "line",
        "number?",
        "Order in the source draft. Reviewed lines show a check instead.",
      ],
      ["ai", "ReactNode?", "Statement-level assistant actions"],
    ],
    example:
      "<ReviewItem c={claim} visit={visit} active={selected} open={openEvidence} send={send} undo={canUndo} />",
    related: ["SourceLink", "DecisionBar", "ChangeHistory"],
    file: "features/review/Items.tsx",
  },
  SourceLink: {
    lead: "Connect a claim to the exact words behind it. Timestamps identify conversation turns. A dated label identifies a previous record.",
    options: ["Transcript", "Prior note", "Conflict"],
    tryIt:
      "Select a timestamp to play or stop audio. In Conflict, compare Prior note with the recorded answer.",
    rule: "Use the current visit’s source registry. Include the date in the accessible name of a previous record. Keep the first source visible when switching examples.",
    avoid:
      "Inventing a timestamp for clinician-added text or a claim without evidence.",
    keys: "Enter or Space opens the passage and plays its audio if available. The return action restores focus to the statement.",
    props: [
      ["source", "Source", "Resolved turn or dated record"],
      ["open", "() → void", "Parent handler for selection and navigation"],
    ],
    example: "<SourceLink source={turn} open={() => openEvidence(turn)} />",
    related: ["EvidencePanel", "ReviewItem"],
    file: "features/review/Items.tsx",
  },
  EvidencePanel: {
    lead: "Read a quote in context. A dated comparison keeps conflicting accounts visible while the reviewer moves between records.",
    options: ["Conflict", "Transcript", "No source"],
    tryIt:
      "Switch to Prior note or search the transcript. A passage’s return link selects its statement.",
    rule: "Use the same blue fill and leading rule as the linked statement. Keep adjacent turns neutral. UI SDK Tabs connects each tab to its panel.",
    avoid:
      "Assuming the latest record is correct. The clinician chooses which source supports an edit.",
    keys: "Use Left and Right Arrow on the tab list. Tab reaches search and return links.",
    props: [
      ["visit", "Visit", "Source text and speaker labels"],
      ["r", "Review", "Resolves links to included and pending claims"],
      ["c?", "Claim", "Selected statement"],
      ["back?", "(claim: Claim) → void", "Omit for read-only mode"],
      ["prior?", "boolean", "Start on the earlier record"],
      ["step?", "number", "Navigation counter for repeated jumps"],
    ],
    example:
      "<EvidencePanel visit={visit} r={review} c={claim} back={selectClaim} />",
    related: ["SourceLink", "Sheet"],
    file: "features/review/Panels.tsx",
  },
  DecisionBar: {
    lead: "Limit choices to actions supported by the evidence. The toolbar changes as the clinician inspects a warning.",
    options: ["Warning", "Unflagged", "Missing source", "Reviewed"],
    tryIt:
      "Open the source to reveal Accept. Cancel the confirmation and switch to Missing source.",
    rule: "A warning requires inspection and confirmation to keep the original. With no source the clinician can replace or exclude the text.",
    avoid:
      "Offering bulk acceptance or saving unchanged wording to bypass inspection.",
    keys: "Tab moves between available choices. Enter or Space activates the focused action. Escape cancels confirmation.",
    props: [
      ["c", "Claim", "Flags, decision and evidence state"],
      ["send", "Dispatch", "Apply a decision or start an edit"],
      ["open", "() → void", "Inspect the linked source"],
    ],
    example: "<DecisionBar c={claim} send={send} open={inspect} />",
    related: ["ConfirmDecision", "ReviewItem"],
    file: "features/review/Items.tsx",
  },
  ReviewProgress: {
    lead: "Show how much work is complete. An exclusion counts as a decision. A warning changes nothing on its own.",
    options: ["In review", "Complete", "Reduced motion"],
    tryIt:
      "Resolve one statement, jump to the next pending item and preview saved decisions.",
    rule: "Count accepted, edited and excluded claims once each. Keep preview available. Hide the counter for manual notes.",
    avoid:
      "Describing completion as accuracy. A fully excluded draft is still empty.",
    keys: "A status announces count changes once. Native progress exposes the value. Torph animates only the visual number.",
    props: [
      ["review", "Review", "Current decisions"],
      ["next", "() → void", "Move to another pending statement"],
      ["preview", "() → void", "Open the reading view"],
      ["reduced?", "boolean", "Force a static counter"],
    ],
    example:
      "<ReviewProgress review={review} next={nextPending} preview={openPreview} />",
    related: ["Preview", "ReviewItem"],
    file: "features/review/Items.tsx",
  },
  Preview: {
    lead: "Read the note as a whole before finalization. Pending and excluded statements remain separate from the reviewed paragraphs.",
    options: ["Incomplete", "Complete", "Empty"],
    tryIt:
      "Compare Original and Reviewed. Check why an incomplete or empty note cannot be finalized.",
    rule: "Require a nonempty result, no pending statements and no unfinished edits. The confirmation locks this local demo only.",
    avoid:
      "Including unfinished edits or finalizing while reading the original version.",
    keys: "Tab and Enter switch versions. Review and Restore return to a statement. Escape cancels the final dialog.",
    props: [
      ["r", "Review", "Current decisions and saved note"],
      ["go", "(claim?: Claim) → void", "Return to the editor"],
      ["send", "Dispatch", "Restore an exclusion or finalize"],
    ],
    example: "<Preview r={review} go={returnToReview} send={send} />",
    related: ["ReadNote", "ConfirmDecision", "ReviewProgress"],
    file: "features/review/Panels.tsx",
  },
  ReadNote: {
    lead: "Reassemble saved statements into paragraphs in their original section order. Manual visits use a single visit note.",
    options: ["Reviewed", "Original", "Manual", "All excluded"],
    tryIt:
      "Compare the sleep sentence across versions. Check what remains after every statement is excluded.",
    rule: "Use the same section selector for preview and the read-only result.",
    avoid: "Merging original and reviewed text into one ambiguous paragraph.",
    keys: "Headings support document navigation. Version controls live outside the reading surface.",
    props: [
      ["r", "Review", "Ordered statements or manual text"],
      [
        "original?",
        "boolean",
        "Show the initial draft instead of the reviewed text",
      ],
    ],
    example: "<ReadNote r={review} original={showOriginal} />",
    related: ["Preview", "ChangeHistory"],
    file: "features/review/Panels.tsx",
  },
  ChangeHistory: {
    lead: "Show the wording before and after each decision. Newest events appear first so a reviewer can reconstruct a correction.",
    options: ["Correction", "Exclusion", "Empty history"],
    tryIt:
      "Undo the latest change. The earlier event stays available below the new revision.",
    rule: "Show actor, time and revision for each decision. Show unchanged wording once, with both decision states.",
    avoid:
      "Erasing an event after Undo or treating local history as a legal signature.",
    keys: "Read events in reverse chronological order. In the workspace Escape closes the surrounding sheet and returns to History.",
    props: [["r", "Review", "Ordered history for this visit"]],
    example: "<ChangeHistory r={review} />",
    related: ["Sheet", "ReviewItem"],
    file: "features/review/Panels.tsx",
  },
  VisitQueue: {
    lead: "Switch between independent visits without losing an unfinished edit. Browsing the list and opening a patient are separate actions.",
    options: ["Mixed states", "Finalized visit"],
    tryIt:
      "Use the arrow keys, then press Enter. Select Taylor to inspect the failed state.",
    rule: "Use UI SDK Listbox with manual activation. Keep the sage fill and leading rule on the selected visit while keyboard focus moves. Show status in text.",
    avoid: "Putting buttons inside options or switching patients on focus.",
    keys: "Up and Down Arrow browse. Enter or Space selects. Tab leaves the list.",
    props: [
      ["visits", "Visit[]", "Ordered patient metadata"],
      ["records", "Records", "Review state by visit ID"],
      ["id", "string", "Selected visit"],
      ["choose", "(id: string) → void", "Activate an option"],
      ["reset", "() → void", "Reset after confirmation"],
      ["sandbox?", "boolean", "Hide the case study link"],
    ],
    example:
      "<VisitQueue visits={visits} records={records} id={activeId} choose={choose} reset={reset} />",
    related: ["ConfirmDecision", "ReviewProgress"],
    file: "features/review/Panels.tsx",
  },
  ConfirmDecision: {
    lead: "Pause before a consequential choice. State the outcome in plain language and give the clinician a clear way back.",
    options: ["Keep original", "Finalize", "Reset"],
    tryIt:
      "Open the dialog and check focus. Cancel once, then confirm to see the outcome.",
    rule: "UI SDK AlertDialog owns focus and keyboard handling. Only explicit confirmation commits. Reserve yellow for finalization.",
    avoid:
      "Preselecting a destructive action or asking for confirmation on every reversible click.",
    keys: "Cancel receives keyboard focus. A press outside keeps the confirmation open. Escape returns to the trigger.",
    props: [
      ["children", "ReactNode", "Trigger content"],
      ["title", "string", "Question naming the decision"],
      ["description", "string", "Plain-language consequence"],
      ["label", "string", "Confirmation verb"],
      ["onConfirm", "() → void", "Commit on confirm"],
      ["className?", "string", "Trigger styling"],
      ["disabled?", "boolean", "Disable until ready"],
      ["primary?", "boolean", "Highlight final confirmation"],
    ],
    example:
      '<ConfirmDecision title="Keep this wording?" description={consequence} label="Keep original" onConfirm={accept}>Accept</ConfirmDecision>',
    related: ["DecisionBar", "Preview"],
    file: "ui/primitives.tsx",
  },
  Sheet: {
    lead: "Bring supporting information into reach without leaving the visit. A centered history view and an edge drawer share one native dialog.",
    options: ["History", "Source drawer"],
    tryIt:
      "Open the overlay and click the shaded area to return. Reopen it and try Escape.",
    rule: "Use a native modal for secondary reading surfaces. Keep the claim near the transcript on small screens.",
    avoid:
      "Layering another focus trap over a native dialog or using a reading surface to confirm a decision.",
    keys: "Escape, Close or a tap outside returns focus to the opener. Dragging across the edge keeps the sheet open.",
    props: [
      ["title", "string", "Visible heading and accessible name"],
      ["close", "() → void", "Parent dismissal callback"],
      ["children", "ReactNode", "Scrollable content"],
      ["drawer?", "boolean", "Anchor at the viewport edge"],
    ],
    example:
      '<Sheet title="History" close={dismiss}><ChangeHistory r={review} /></Sheet>',
    related: ["EvidencePanel", "ChangeHistory"],
    file: "ui/primitives.tsx",
  },
  Brand: {
    lead: "Identify the workspace with a compact wordmark. Keep the independent concept disclosure legible wherever the mark appears.",
    options: ["Document", "Queue", "Transcript"],
    tryIt: "Compare the mark on three working surfaces.",
    rule: "Use the same monochrome mark and visible name across Trace. The parent owns spacing and navigation.",
    avoid:
      "Using the symbol alone as a control or implying a provider affiliation.",
    keys: "The SVG is decorative. The text supplies the name. A parent link must supply a destination and focus style.",
    props: [],
    example: "<Brand />",
    related: ["VisitQueue", "Sheet"],
    file: "ui/Brand.tsx",
  },
};
