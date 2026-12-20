# Checking the cost of statement review

## Question

When sources and decisions are visible beside the draft, do fewer seeded errors survive the review at comparable completion time? Specifically watch for a reviewer treating silence from the system as approval. No results have been collected.

## Protocol

Recruit 4–6 people familiar with clinical documentation. Obtain consent, use synthetic cases only and collect anonymous counts by hand. Ask participants to avoid real patient details. Use the same computer, browser and viewport for both methods. Start each task on a fresh page. Keep the moderator key out of view. Avoid the case study and the walkthrough until after the session.

> Review this draft against the visit and prepare a note you would be comfortable finalizing.

Give no hints about the number or location of errors. Start the clock when the draft opens. Stop when the participant confirms finalization. Record abandonment separately. Avoid coaching, including during source lookup. Ask afterward which details they checked first, what they trusted, where they needed more context and which actions felt repetitive.

| Rotation | First | Second |
|---|---|---|
| 1 | Trace A | Editor B |
| 2 | Editor A | Trace B |
| 3 | Trace B | Editor A |
| 4 | Editor B | Trace A |

For six participants, repeat 1 and 2. For five, randomly choose one extra rotation. Keep the second visit hidden until the first is complete. These two matched tasks share a structure and may introduce learning effects. Jamie and Taylor are separate recovery exercises.

- Trace A and B run at [/pilot/a](http://127.0.0.1:3000/pilot/a) and [/pilot/b](http://127.0.0.1:3000/pilot/b) with ephemeral single-visit state. Reload between tasks.
- Open [Editor A](research/a.html) or [Editor B](research/b.html) as local HTML files. Both allow continuous editing beside the transcript. No data leaves the page.
- Review [Task A](research/a.md) and [Task B](research/b.md) before the pilot. Use the [moderator key](research/key.md) and [worksheet](research/counts.csv) offline.

## Scoring and interpretation

Primary outcome per task = seeded errors retained / seeded errors introduced. Score retained meaning even after paraphrase. Also record unflagged misses, newly introduced inaccuracies, lost useful facts and elapsed seconds separately. A removed error can still cost a true fact. Score each independently. Opening a source is an interaction, never evidence of correct interpretation.

Compare paired outcomes and describe order effects. If people finish faster but miss more errors, revisit warning prominence and navigation before expanding the study. If review is consistently slow, investigate repeated controls and context changes. This small pilot is qualitative and cannot establish clinical efficacy.
