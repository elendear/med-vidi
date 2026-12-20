# Case study motion

The audio stays at 04:32. The reader can follow a phrase into a draft and back, then use the same comparison to spot a second error at 06:15. The strongest frame is the five filled weekdays opposite a single Friday. Keep both statements readable at every point.

## Timeline

Scroll ranges give the distance from the lower viewport edge to the top of the subject, in viewport heights. The reader controls speed and can reverse a comparison. Time values are relative to the indicated action.

| Element and source | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Navigation · CaseStudy.tsx 39 | Orientation | Chapter boundary | Immediate | Two pixel line and active text | Follows the visible section, including Back and the page end |
| Evidence band · case.module.css 1007 | Lead | 8vh | 22vh | Draw left to right across the gap | The statement reaches its source |
| Waveform · decisions.module.css 504 | Lead | 4vh | 21vh | Expand around the centre line | Keep the same recording through edits. Playback takes priority |
| Active step · decisions.module.css 445 | Support | Pointer action | 200ms in, 100ms out | Retarget the underline | Together with the new state |
| Correction · decisions.module.css 468 | Lead | Correct | 160ms | Strike the error | The sentence stays legible |
| Draft or previous state · decisions.module.css 484 | Lead | Pointer action | 160ms | Enter from 1.5% of the panel width | Carry 04:32 through each step |
| Scenario arrow · case.module.css 990 | Support | Pointer selection | 160ms | Settle at the selected row | Copy and result change immediately |
| Weekdays · case.module.css 1025 | Lead | 6vh | 19vh | Reveal five days, then isolate Friday between 21vh and 32vh | Each comparison enters separately on narrow screens |

## What stays still

- The header stays pinned at 80px on desktop and 112px when navigation wraps. Anchors and focus targets clear it. There is no scroll lock.
- The recording panel and controls stay put so a correction can be checked against the same source.
- Day labels and quotes stay legible even while the comparison is forming.
- Screenshots retain their scale at all widths. The revised warning stays highlighted even when the words wrap.
- The pilot ends with a reading pause. No idle loops or automatic playback.

## Feel check

Scrub the join between statement and source, then the moment Friday becomes the only supported day. At the correction, check that attention lands on the changed word before reading the draft. Interrupt a forward step with Back, switch scenarios rapidly and repeat with reduced motion. All conclusions must remain readable with animations disabled.

## Motion review

| Before | After | Why |
| --- | --- | --- |
| The screenshot changed scale on every pass | The screenshot is stable. The evidence diagram carries the movement | Repeated zoom made small text harder to track |
| Enter replayed the stage transition and both scenario panels | Keyboard actions are immediate. Pointer input moves the indicator | Frequent comparisons should not wait for the interface |
| A reversal dimmed the new text and restarted the underline | Full contrast throughout. The line can reverse in flight | Keep the corrected word visible at the moment of comparison |
| The reset notice repainted its highlight on scroll | The new data categories stay marked | The warning is meaningful at every scroll position |
| Five static links for seven chapters | Seven links with one current location after the introduction | Two chapters previously had no destination in the header |

**Verdict — Approve.** In Chrome at 0.32× playback speed, the reversal keeps the text legible. Initial keyboard activation triggered three recording animations and two scenario animations. Both now trigger zero. The header has no idle motion. Scroll controls the diagrams, while the actual playback duration controls the audio progress.

[Quick reversal before](reversal-before.jpg) · [Quick reversal after](reversal-after.jpg)

## Browser frames

[Statement reaches the gap](link-mid.png) · [Strike in progress](strike.png) · [Correction settled](correction.png) · [Friday in progress](week-mid.png) · [Completed comparison](week.png)

[Desktop anchor](header-desktop.png) · [Small screen anchor](header-mobile.png)
