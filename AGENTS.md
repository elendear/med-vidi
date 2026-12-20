<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Trace implementation rules

- Read docs/decisions.md and inspect features/review, ui and existing stories before adding a component. Keep the supplied Trace-Agent-Kit files unchanged.
- Prefer the existing UI SDK React parts and consult the installed component docs. Give each listbox, tab group and confirmation one keyboard and focus owner. Use native dialog for long overlays. Do not patch dependencies or place editable controls inside an option.
- Reuse semantic --trace-* roles in CSS Modules. Reserve brand yellow for primary actions. Keep surfaces and text neutral in both themes. Use --trace-visit-selected with --trace-visit-edge for the active visit and --trace-evidence with --trace-evidence-edge for a selected statement and its linked source. Never use these accents as approval or risk signals. Underline evidence times and pair warnings and decisions with icons and labels. Respect reduced motion and keyboard focus.
- Keep state transitions and derived note content in domain/review.ts. Distinguish original evidence, chosen evidence, unfinished input and committed text. Treat every model result as untrusted. Never infer correctness from flags or attach evidence to a clinician-only replacement.
- Keep seeded draft generation in server/draft.ts. Browser-only assistance lives in features/review/collaboration.ts and local.ts. Keep model assets outside bundles. Preserve the explicit demo mode. No model keys, external fallback, real records, user text in requests, or analytics. Check request identity and reject mutations after finalization. Scope storage to the app’s review, language and theme keys. Reset demo preserves language and appearance. Check semantic color pairs in both themes.
- Cover state invariants in Vitest and add an interactive story with the shared reducer. Check keyboard, narrow layout, axes of failure, review text and persistence in Playwright. Run the README verification commands. Update docs/qa.md with actual evidence.

Example request for the next agent

> Add a synthetic intake form as a dated source. Inspect SourceLink and EvidencePanel, reuse ReviewItem unchanged, validate the ID against its visit and retain both original and selected references. Add a conflict story, an invalid-link unit test and a keyboard round trip in Playwright.

## Design system documentation

Keep MDX entry points in features/system. Reuse Page, Options and CopyText for documentation controls. Use the actual UI components and domain/review reducer in Live.tsx. Reset and variant switches must stay local to each example. Add new exported components to the catalog list, reference data and Storybook navigation order. Update tests/catalog.mjs and the expected documentation count in tests/stories.mjs when adding a guide. Use the Storybook 11 storySorts setting in .storybook/main.ts.
