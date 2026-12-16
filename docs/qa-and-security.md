# Voltway: QA and security note

Date: 15 December 2026 · Build: Expo SDK 58, Expo Router, expo-notifications 58.1

## Summary

All spec acceptance criteria pass in automated flow tests (57 of 57), and the iOS bundle compiles cleanly with no TypeScript errors. Native-only behaviour (the real iOS prompt, lock-screen tap, cold start) can't be automated without a device, so it's covered by the iPhone checklist below. The security review found no high or critical issues. Six moderate npm advisories sit in build tooling and an SVG CSS parser that never sees untrusted input, so they're accepted with reasons. Four defects were found and fixed during QA.

## How it was tested

1. **Static checks:** `npx tsc --noEmit` (clean) and `npx expo export --platform ios` (bundles cleanly).
2. **Automated flow tests (`qa/flows.js`):** the app's web build driven by headless Chrome. The browser has no OS permission dialog, so the tests inject the permission state (undetermined, granted or denied) and the prompt's answer through a web-only hook that iOS and Android never read. Every assertion reads the real event store.
3. **Visual check:** screenshots of the list, detail, notify-me sheet, primer, denied card, event log and invalid deep links.
4. **On-device checklist:** for what only a real iPhone can show (below).

## Test matrix: spec acceptance criteria

| # | Criterion | Result |
|---|---|---|
| A1 | Primer shown on first notify-me, never at launch | Pass |
| A2 | "Not now" saves the request and confirms in-app | Pass |
| A3 | Product list shows the in-app "Watching N sizes" badge | Pass |
| A4 | Primer re-asked on a later notify-me intent | Pass |
| A5 | No third primer (cap of one re-ask) | Pass |
| A6 | `app_opened` is the first event of a session | Pass (after fix 2) |
| A7–A8 | `push_primer_shown` and `push_primer_dismissed` each fire twice, with `attempt` | Pass |
| A9 | `notify_me_tapped` carries `size` and `colour_preference` | Pass |
| A10 | The OS prompt is never requested after "Not now" | Pass |
| A11 | Every event has an anonymous UUID device ID, session ID and ISO timestamp | Pass |
| A12 | `view_item` carries item, price, GBP, size, colour and source | Pass |
| A13 | `view_item_list` fires | Pass |
| B1–B3 | Accept → iOS prompt → granted → confirmation, `push_primer_accepted`, `push_permission_result: granted` | Pass |
| B4 | `notification_scheduled` carries campaign, 10 s delay and deep link | Pass |
| B5 | "Any colour" restocks a different colour, "this colour" the same one | Pass |
| B6 | Opening the notification's route shows the variant in stock, preselected, with an "It's back" banner | Pass |
| B7 | A granted user skips the primer next time | Pass |
| C1–C2 | iOS denied → "Open Settings" card, request kept, `push_permission_result: denied` | Pass |
| C3 | A denied user is never re-primed | Pass |
| D1 | Deep link preselects size and colour | Pass |
| D2 | Unknown product ID → safe "couldn't find that bike" screen | Pass |
| D3 | Invalid size or colour is ignored and defaults are used | Pass |
| D4 | Markup in parameters is rendered as text, never as markup | Pass |
| D5 | A spoofed `source=notification` with no restock shows no false "It's back" | Pass (after fix 3) |
| E1–E3 | Event log lists events, shows the device ID, and Reset demo clears state | Pass (after fixes 1 and 4) |
| E4 | No PII-like fields in local storage | Pass |
| F1–F2 | Product page: Specification accordion open by default; FAQ, Warranty, Cycle to Work Schemes and Finance closed | Pass |
| G1–G2 | Sticky footer hidden while the in-page CTA is visible; on scroll it shows name, price, selected variant and Add to basket | Pass |
| G3–G5 | Sticky footer mirrors the page state: Notify me (opens the sheet) for sold-out, Select size (scrolls to sizes) with no size, Watching once an alert exists | Pass |
| H1–H2 | Brand splash (rider, logo, "Find your Voltway.") shows on launch and hands off to the Bikes home screen; skipped when a notification tap opens the app | Pass |
| H3–H6 | Bottom tabs Workshop, Bikes, Parts, Basket all render; Basket has an empty state | Pass |
| H7–H11 | Add to basket confirms, fires `add_to_cart`, shows in Basket with subtotal and a tab badge; Remove works | Pass |
| H12–H14 | Account icon (top right, tabs and product page) opens a "coming soon" sheet; sign-in fields can't be edited | Pass |
| F3–F6 | Accordions open and close on tap; Cycle to Work saving and finance monthly price are calculated from the bike's price | Pass |

## Defects found and fixed

1. **Device ID showed "pending" in the event log** if the log was opened before start-up finished. It's now reactive.
2. **`view_item_list` was logged before `app_opened`**, because start-up was asynchronous. `app_opened` now jumps the start-up queue.
3. **"It's back" banner could show on a sold-out variant** if a link claimed `source=notification`. The banner now requires the variant to actually be in stock.
4. **Notification calls crashed the web preview** (`getLastNotificationResponse`, `cancelAllScheduledNotificationsAsync`). They're now guarded to native only. This had no iOS impact, but it made automated QA possible.

5. **Light theme: "Select a frame size" label was invisible** (white text on light grey) after the switch to the light theme. Caught by the sticky-footer test; now uses the muted text colour.

Also fixed from the visual review: the primer copy "Size L Apexs" now reads "Size L frames on the Apex".

## iPhone checklist (repeat before recording)

Start with Expo Go freshly installed (so iOS hasn't been asked yet), then use **Reset demo**.

- [ ] App opens on the product list with no permission prompt.
- [ ] Traverse, size M → Notify me → primer appears → **Not now** → "No problem" card. No iOS prompt.
- [ ] Back to list: "Watching 1 size for you".
- [ ] Apex, size L → Notify me → Any colour → primer appears a second time → **Turn on alerts** → iOS prompt → **Allow** → "Done" card.
- [ ] **Background:** lock the phone, the notification arrives in about 10 s, tap it → Apex, size L, Stealth Black preselected, "It's back" banner, "Add to basket" enabled.
- [ ] **Foreground:** schedule another alert and stay in the app; the banner shows in-app; tap it → correct product.
- [ ] **Cold start:** schedule an alert, swipe Expo Go away, wait for the notification, tap it → lands on the product. (Expo Go reloads the project first, so this one is slower. See the caveat below.)
- [ ] Event log (long-press logo): `notification_opened` shows `cold_start` true or false correctly.
- [ ] **Denied path:** Settings → Notifications → Expo Go → off. Notify me on another size → no primer → "Notifications are off" card → **Open Settings** opens iOS Settings.
- [ ] Metro terminal shows `[analytics] …` lines for each event.

## Security and privacy review

Proportionate to a local demo app with no backend, no accounts and no network calls of its own.

| Area | Finding | Status |
|---|---|---|
| Deep-link parameters | `id` is matched against the catalogue; `size` and `colour` against fixed allow-lists. Anything else falls back safely. React Native renders text, never HTML, so injected markup is inert (D2–D4). Notification taps route only to the in-app path stored in the notification payload the app itself created. | OK |
| Spoofed links | A link can claim `source=notification`, but it can only preselect a variant; it can't change stock, price or state (D5). | OK |
| Secrets | No API keys, tokens or credentials in the repo or config. `.gitignore` excludes signing keys (`*.p8`, `*.p12`, `*.key`, `*.jks`, `*.mobileprovision`) and `.env*.local`. There's no push token, because notifications are local. | OK |
| Local storage | AsyncStorage (unencrypted app sandbox) holds: a random device UUID, the event log (last 300 events), saved alerts (product, size, colour, preference) and primer counts. Nothing sensitive, so encryption (SecureStore) isn't warranted. Reset demo clears it. | OK |
| Accounts | Sign in / register is visible but disabled: no email, name or password can be entered or stored. This keeps the privacy answers at "not linked to identity". | OK |
| PII in logs | Events and console output contain product and variant IDs, permission state, timestamps and the anonymous ID only. No name, email, phone, location, IDFA/GAID or contacts (E4). | OK |
| Tracking | No cross-app tracking, no advertising ID, no third-party SDKs, so no App Tracking Transparency prompt is needed. The iOS privacy manifest declares `NSPrivacyTracking: false`. | OK |
| Permissions | Only notifications are requested, only after an explicit user action. Android declares `POST_NOTIFICATIONS` only. | OK |
| Privacy answers | Matches what the store note will claim: product interaction and device ID, for analytics, not linked to identity, not used for tracking. If events were sent to a server in production, the same answers hold, with "collected" now true and "linked to identity" still false. | Consistent |
| Dependencies | `npm audit`: 0 critical, 0 high, 6 moderate. They're in `minimatch` via `@expo/fingerprint` (build-time file globbing) and `css-what`/`css-select` via `react-native-svg` (parses CSS in SVG files, while this app only draws its own shapes). The suggested `--force` fix downgrades to Expo SDK 52, which would break Expo Go. Accepted; revisit on the next SDK. | Accepted |
| Accessibility (contrast) | Light theme text colours meet WCAG AA: body text 11.3:1, muted text 6.0:1 on white, blood red 6.6:1, success green 5.4:1. Silver is decorative only. | OK |
| Web-only QA hook | `globalThis.__qaPermission` is read only when `Platform.OS === 'web'`. On iOS and Android the real OS permission APIs are always used. | OK |

## Known limitations

- **Expo Go caveats:** the notification shows "Expo Go" as the app; the permission belongs to Expo Go, not Voltway; and cold-start taps reload the project first. A development or store build removes all three.
- **Restock is simulated** on-device. In production, a backend inventory event would trigger a remote push (APNs/FCM, for example through a mobile engagement SDK), and the "watching" list would sync to the customer profile.
- **Images** are vector illustrations, not photography.
- **Web preview** is for QA only. Notifications don't run there.
