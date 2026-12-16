# AI build log

Tools: Claude (Claude Code, in a cloud workspace) for planning, the spec and all of the code. Chris set the requirements and made every product decision; the AI did the building.

## Where AI helped

- **Spec to working app in one pass.** A structured prompt (context, screens, flows, acceptance criteria, out of scope) produced the whole app: four screens, the permission rules, notifications, deep links and the event schema. The acceptance criteria doubled as the QA test list.
- **Edge cases a first draft misses.** It added the "size is in stock in another colour" path, hid "Any colour" when the size is already available elsewhere, and made the "It's back" banner check real stock.
- **QA at speed.** It wrote 32 automated flow tests and found four real defects (event ordering, a stale device ID, a spoofable banner, web crashes) that would have embarrassed the demo.
- **Store paperwork.** It drafted the iOS privacy manifest and Android permissions straight from the event list, so the privacy answers and the code can't drift apart.

## Where AI failed or needed a human

- **Out-of-date knowledge.** Its training predated the current Expo SDK. It first scaffolded SDK 54 (the last version it could confirm on the App Store) and had to be corrected when Chris's Expo Go reported SDK 58. Lesson: give the AI the facts from the device, not its memory.
- **Sandbox limits.** It couldn't reach Expo's servers or stock-photo sites from its environment, so it drew vector bikes instead of using photos, and it couldn't run the app on a real iPhone. The lock-screen tap and cold start still need a human with a phone.
- **Platform gotchas it only caught by testing.** Notification APIs that don't exist on web crashed the preview until it guarded them.
- **Copy.** It wrote "Size L Apexs" in the primer. It's fine for structure, but a human still has to read every word.
- **Judgement calls stayed human.** Size versus colour as the non-negotiable, the re-ask cap, and "stick to the scope" (no alternatives rail, no email fallback) were Chris's calls. Left alone, AI tends to add scope.

## Prompting lessons

- Be specific on **constraints** (Expo Go, no Xcode, free accounts only) and **acceptance criteria**. They did more to shape the output than any description of the look.
- State **out of scope** explicitly, or the AI will gold-plate.
- Ask for **verification** (type-check, bundle, automated tests, screenshots), not just code.
