# Review workspace motion

## Timeline

One response at a time. Start each timeline on the actual state change. A completed step means the workflow progressed, never that a clinician approved the text.

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Drawer · trace.module.css 664 | Lead | Open | 200ms | Settle from the right | Carry all content together |
| Recording or history sheet · trace.module.css 670 | Lead | Open | 200ms | Small vertical settle | Same family as the drawer |
| Working status · Assistant.tsx 522 | Lead | Request | Immediate | Real activity indicator and text | Stop takes keyboard focus immediately |
| Completed generation step · Assistant.tsx 504 | Lead | Stage change | 160ms | Reveal the tick inside the fixed marker | Together with the next current stage |
| Answer, suggested revision or findings · Assistant.tsx 568 | Lead | Response ready | 160ms | Settle as one block | No stagger and no simulated typing |
| Review progress · Items.tsx 407 | Support | Committed decision or undo | 180ms | Reveal the filled portion | Together with the count |
| Button · trace.module.css 735 | Support | Pointer down | 100ms | Small scale change | Release in 160ms |

## What stays still

1. Keep source quotes and prompts in place when an answer appears. The viewport can scroll to reveal controls and long results.
2. Keep the four step labels aligned while numbers turn into checkmarks.
3. Show error, cancellation and retry controls immediately.
4. Keep active text at reading contrast. Do not animate decisions into the note before confirmation.
5. Skip discretionary motion for keyboard commands, static examples and reduced motion.

## Feel check

Scrub the handoff from the first to the second generation step. Check label alignment, stop during a later step, retry and switch from a question to a revision. Verify that long results start at their heading on a small screen. After applying a change, undo immediately to check interruption. Verify the same decisions with keyboard input and reduced motion.

## Motion review

| Before | After | Why |
| --- | --- | --- |
| The mobile drawer and centred dialog both moved vertically | The drawer settles from its right edge. The sheet settles vertically | Each surface communicates its origin |
| A 22px number became a 16px icon and the row shrank by 2px | Each stage uses a fixed 24px slot. Only the tick is drawn | The four labels and Stop stay aligned |
| The current step was repeated below the list | The status shows a real step count, then the current statement count. The accessible text retains the stage name | Long translated labels no longer push Stop down |
| The request removed the focused button | Stop takes focus. Cancelling returns to the request action. Completed results start at their heading | The next available action stays reachable |
| Each follow-up inserted a previous turn above the prompts | Prior questions follow the current response. The active question remains selected | The prompt list stays at the same position in the panel |
| The progress fill changed width | The fill translates within a fixed track. Native progress retains the accessible value | Undo can reverse the transition without resizing the track |
| Keyboard actions replayed surface and selection feedback | The workspace skips these transitions on keyboard input | A shortcut does not delay a comparison |

**Verdict — Approve.** The action, feedback and result are distinct. There is no staged typing or added wait. Check the first handoff and a follow-up at 0.4×, especially the active marker, the prompt position and the arrival of the response. Playback and loading indicators represent ongoing work.

[Generation before](motion/generation-before.png) · [Generation after](motion/generation.png) · [320 px](motion/generation-ru.png) · [Follow-up before](motion/follow-before.png) · [Waiting](motion/follow-working.png) · [Response](motion/follow-result.png)
