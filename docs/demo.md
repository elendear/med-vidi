# A 90-second walkthrough

Open the [live demo](https://med-vidi.vercel.app/) and the [ReviewItem story](https://med-vidi-storybook.vercel.app/?path=/story/review-reviewitem--transcript) in separate tabs. Start with Alex Morgan in the demo. If you have tried it before, **Reset demo** clears your previous demo edits. The case study contains spoilers.

| Time | Show | Explain |
|---|---|---|
| 0–20 s | Play 04:32, compare the highlighted answer, choose Edit and type “Falling asleep is easier, but the patient still wakes twice most nights.” Save changes. | The original sentence confused sleep onset with uninterrupted sleep. The correction stays next to the evidence. |
| 20–40 s | Open 06:15. Edit to “Patient works from home on Fridays.” Save. | A valid link and no warning still allow a wrong inference. |
| 40–60 s | Select coaching and Exclude. Open 02:10 and 11:08 in turn and Accept each. | There is no source for coaching. Progress counts decisions, including an exclusion. |
| 60–75 s | Preview note. Toggle Original and Reviewed. Finalize demo note and confirm. | Check the four remaining statements together. The local note becomes read-only. |
| 75–90 s | History, then switch to ReviewItem in Storybook. | Show the before and after text. Try the Prior Note Conflict story to see the same editor with two sources. |

For a longer session, switch to Jamie and compare dates before editing. With Taylor, try Retry, then reset and try Write manually. The session contains synthetic data only. Nothing is signed, transmitted or saved to an EHR.

## Showing the system

Start with Foundations / Overview. Open Interaction states and switch between Wording, Unflagged and Missing source. Show why inspecting a source changes the available actions while the decision stays pending. In Components / ReviewItem, edit and undo, then follow the related link to DecisionBar. End with the component props and the corresponding full workspace under Review / ReviewItem / Transcript. Each guide has its own disposable example state.

## Five assisted workflows

Begin with Alex’s original sample in the [live demo](https://med-vidi.vercel.app/). Demo AI starts with preset prompts. For free-form questions, open **Ask AI** and choose **Use local AI**. Allow time for the first 1.11 GB download. For transcription, open **Recording** and choose **Transcribe**. Whisper downloads separately (about 66 MB).

1. Choose Generate draft. Stop once, restart and inspect the proposed sentences with their timestamps. Discard to keep the seeded errors for the rest of the walkthrough. Use draft is available only before any authored changes or decisions.
2. Select the sleep claim at 04:32. In Ask AI choose What’s missing? Compare the response to the quote. In Local AI ask a follow-up about frequency. Closing the sheet clears the conversation.
3. Choose Rewrite with AI. Ask for both details, inspect removed and inserted words, try another version and apply one. Open History and check the approval. Undo restores the previous state. If a number cannot be grounded, use manual editing or request another proposal.
4. Switch to Jamie. The assistant asks which work schedule to record. Open Clarify with AI, select Apr 16 at 03:02 and check that the revision preserves the switch to days last Monday.
5. Return to Alex and open Second review from the document or reviewed preview. Locate five days versus Fridays. Return to the statement, correct it, and exclude the unsupported coaching claim. Verify every remaining statement before finalizing.

Switch to RU during an edit. The typed wording stays unchanged. The source and interface use Russian. The case study presents the five scenarios in both languages.

## From sound to a reviewable draft

Start with an open visit before finalization. Use fictional material only. With the local speech and language models installed, open Recording and record a short example such as “Falling asleep is easier. I still wake up twice most nights.” Stop and transcribe. Replay each time and correct any recognition errors. Choose Draft from recording and Generate draft. Compare the proposed wording with the audio, especially the frequency of waking. Choose Use draft and replay a timestamp from the document. Switch back to the original document to show that its review history is intact. Reloading clears the recording and its draft.
