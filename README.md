# Voltway: back-in-stock e-bike app

A small shopping app for **Voltway**, a fictional London e-bike brand, built as a demo project. It shows the mobile parts that web doesn't have to deal with: a primed notification permission, a sensible path when the user says no, a local "back in stock" notification that deep-links to the exact product and variant, and GA4-style events in an on-device debug log.

Built with Expo SDK 58 and Expo Router. It runs in **Expo Go** on an iPhone, with no Xcode and no paid accounts.

## Demo video

[Watch the 2-minute demo](submission/voltway-demo.mp4) (iPhone, with voiceover).

## Product decisions

**Assumptions.** Voltway sells direct to consumer. Frames sell by size and restocks are small, so size, not colour, is the hard constraint. The restock is simulated 10 seconds after a request. Events stay on the device here; in production they would go to a customer engagement platform.

**Point of view.** On mobile, the OS permission prompt is the scarcest asset a marketer has: it appears once, and a "Don't Allow" is close to permanent. So the app treats the ask as the experiment, not as a setup step.

**Tradeoffs I chose**

| Choice | What it costs | Why |
| --- | --- | --- |
| Ask only on a notify-me intent, never at launch | Fewer people ever see the prompt | Those who see it have a reason to say yes, and the one-shot prompt is not wasted |
| "Not now" re-asks once, at most | Lower total opt-in | Trust: a nagged user denies at OS level, which ends the channel |
| "Any colour" option | A less precise promise | More requests match a restock, so more alerts convert |
| Local notification, simulated restock | Not a real trigger | Proves the flow on free accounts; remote push from inventory is the production step |
| Fall back to an in-app alert when push is unavailable | Less reach than push | The request is never lost, and the user is never promised an alert we can't send |

**Data to orchestration.** `notify_me_tapped` captures intent with the variant and colour preference (the targeting data). A restock is the trigger. The notification carries the campaign and a deep link to the exact variant. `notification_opened`, then `view_item` with `source: notification`, then `add_to_cart` closes attribution. `push_primer_shown` (attempt 1 or 2) and `push_permission_result` give the data to A/B test ask timing and copy. Channel choice (push, else in-app, later email or WhatsApp) is the orchestration.

**Real time versus asynchronous.** Real time: restock to alert (scarce sizes sell out within days of a restock), deep-link routing, and in-app state. Asynchronous: event upload, audience building, experiment readouts and privacy-label updates.

**Foundation versus customer value.** Foundation: the event schema, anonymous device ID, permission-state model, deep-link router and channel fallback. Customer value built on it: never miss your size, and land on the exact bike when it's back.

**Customer value, business value, risk.** The rider gets first chance at a scarce size. The brand captures demand that would otherwise leak to a competitor, and turns sold-out traffic into an owned audience. The risks are over-alerting that burns permission, an inaccurate inventory feed sending a false "it's back", and App Store review rejecting a catalogue with no checkout.

**Now versus later.** Now: the permission flow, back-in-stock alerts and measurement. Later: price-drop alerts, in-size alternatives for decliners, a cross-channel fallback, and tests of who to alert first when a restock is smaller than the waiting list.

## Run it on your iPhone (about 5 minutes)

You need Node.js LTS on your Mac and **Expo Go (SDK 58)** from the App Store on your iPhone. The Mac and iPhone must be on the same Wi-Fi.

In Terminal:

```bash
git clone https://github.com/CDKennedy247/voltway-app.git
cd voltway-app
npm install
npx expo start
```

Scan the QR code with the iPhone **Camera** app and tap the banner to open it in Expo Go.

If the QR code won't connect (office or hotel Wi-Fi often blocks it), stop the server and run `npx expo start --tunnel` instead.

### Before you demo: reset notification permission

In Expo Go the notification permission belongs to **Expo Go**, not to Voltway. If you've ever allowed or denied notifications for Expo Go, iOS won't show the prompt again, so the primer → iOS prompt step won't appear.

- To check: iPhone **Settings → Notifications → Expo Go**. If it's listed, the decision has already been made.
- To reset: delete Expo Go, reinstall it from the App Store, and open the project again.
- In the app, long-press the **VOLTWAY** logo (or tap "Demo tools · event log" at the bottom of the list) and tap **Reset demo** to clear saved alerts, primer history and the event log.

## What's in the app

| Screen | What it does |
|---|---|
| Brand splash | On launch: the logo, a rider on an Apex and "Find your Voltway.", then a fade to Bikes. Tap to skip. Skipped when a notification tap opens the app, so the customer lands on the bike straight away. |
| Tabs and header | Bottom tabs: Workshop, Bikes (home), Parts and Basket (with a count badge). Top right: a sign in / register icon that opens a "coming soon" sheet. |
| Workshop, Parts | Credible placeholder screens: a service menu with prices, and a parts catalogue preview. Booking and buying aren't live. |
| Basket | Items added from a product page, with size, colour, quantity, subtotal and Remove. Checkout shows "coming soon". |
| Product list | Light theme with black, blood red and silver as brand accents. Four e-bikes with an illustration, price, battery range and a stock badge. Shows "Watching N sizes for you" when the user has saved alerts. |
| Product detail | Swipeable gallery on a white studio background, colour and frame size (S–XL) selectors, then Specialized-style accordions: Specification (open), FAQ, Warranty, Cycle to Work Schemes and Finance. Once the in-page button scrolls away, a sticky footer keeps the price, selected variant and the right CTA (Add to basket, Notify me, Select size or Watching) in reach. Sold-out sizes are marked. Out of stock → "Notify me when it's back". If the size is in stock in another colour, it says so first. |
| Notify-me sheet | Frame size is required (it's the non-negotiable on a bike). Colour is "Only this colour" or "Any colour". |
| Push primer | Shown only after a notify-me intent, never at launch. Explains the value, then "Turn on alerts" (shows the iOS prompt) or "Not now". |
| Event log | Hidden behind a long-press on the logo. Shows every event with its properties, the anonymous device ID and the permission state, plus Export JSON and Reset demo. |

### Permission rules

1. No prompt at launch. The primer appears only when the user taps "Notify me", which is an in-context, value-led moment.
2. **Not now** is respected. The request is saved and shown in the app (on the product page and at the top of the list) instead of by notification.
3. We re-ask **once at most**, and only on a later notify-me intent. After two primers, we stop asking.
4. If iOS permission is **denied**, we never show the primer again. A soft card explains that the request is saved and offers **Open Settings**.
5. If permission is already granted, notify-me skips the primer and schedules straight away.

### Notification and deep link

- With permission granted, a local notification fires about **10 seconds** later (a simulated restock).
- "Only this colour" restocks that exact colour. "Any colour" restocks a different colour, to show the value of flexibility.
- Tapping the notification opens the exact product with **size and colour preselected** and a "It's back" banner. It works when the app is in the foreground, in the background, and from a cold start.
- The route is `/product/{id}?size=&colour=`. In a store build that's `voltway://product/apex?size=L&colour=blood-red`. In Expo Go the same route is `exp://<your-mac-ip>:8081/--/product/apex?size=L&colour=blood-red` (the event log shows the exact link).
- Unknown product IDs show a safe "We couldn't find that bike" screen. Unknown sizes or colours are ignored.

### Events

GA4-style names. Every event carries `event_name`, `timestamp`, an anonymous random `device_id`, `session_id` and `platform`. They're printed to the Metro terminal (`[analytics] …`) and shown in the event log.

| Event | Key properties |
|---|---|
| `app_opened` | `launch_source`: direct, notification or deep_link |
| `view_item_list` | `item_list_id`, `items` |
| `view_item` | `item_id`, `item_name`, `item_category`, `price`, `currency`, `size`, `colour`, `source` |
| `add_to_cart` | `item_id`, `item_name`, `size`, `colour`, `price`, `currency`, `quantity` |
| `notify_me_tapped` | `item_id`, `size`, `colour`, `colour_preference` (this_colour or any_colour) |
| `push_primer_shown` | `attempt` (1 or 2), `trigger`, `item_id` |
| `push_primer_accepted` | `attempt`, `item_id` |
| `push_primer_dismissed` | `attempt`, `item_id`, `reask_left` |
| `push_permission_result` | `status`: granted or denied |
| `notification_scheduled` | `item_id`, `size`, `colour`, `colour_preference`, `campaign`, `delay_seconds`, `deep_link` |
| `notification_schedule_failed` | `item_id`, `platform_error` (logged if the OS refuses or a call hangs; the alert falls back to in-app) |
| `notification_opened` | `item_id`, `size`, `colour` (the variant that came back), `campaign`, `colour_preference`, `cold_start` |

No name, email, phone, location, advertising ID or contacts are collected, and nothing tracks the user across other apps. Everything stays on the device. There's no backend.

## Running the demo

Start from a reset (see above), with the Metro terminal visible on your Mac if you want to show console events.

The notification banner will say **Expo Go**, not Voltway. That's expected in Expo Go. The app name, icon and notification identity only come with a real build.

## Project layout

```
src/app/_layout.tsx          Root stack, brand splash, app_opened, notification tap routing (incl. cold start)
src/app/(tabs)/              Bottom tabs: Workshop, Bikes (index, the PLP), Parts, Basket
src/app/account.tsx          Sign in / register, coming soon (disabled)
src/app/product/[id].tsx     Product detail, variant selection, outcome cards
src/app/debug.tsx            Event log, anonymous ID, permission state, reset
src/components/NotifyFlow.tsx  Notify-me sheet + push primer and the permission rules
src/components/BikeArt.tsx   Vector bike illustration, tinted per colour
src/components/Accordion.tsx Expandable section used on the product page
src/data/productInfo.ts      FAQ, warranty, Cycle to Work and finance copy (illustrative)
src/lib/analytics.ts         GA4-style track(), anonymous device ID, local event store
src/lib/notifications.ts     Permission, local notification scheduling, deep links
src/lib/store.ts             Saved alerts, primer history, simulated restocks (AsyncStorage)
src/data/products.ts         Catalogue and stock matrix
qa/flows.js                  Automated flow tests (see docs/qa-and-security.md)
docs/                        QA and security note, AI build log
```

## Builds

| Platform | Build | Status |
|---|---|---|
| Android | [EAS preview build (APK)](https://expo.dev/accounts/ckennedy247/projects/voltway/builds/20b5cea0-cb3c-4647-9b7f-2c50e7c609c4) | Installable APK from a free Expo account. Tested on an Appetize emulator: local scheduling works. Testing caught two Android bugs (notification channel; Android 13+ reporting "denied" before the first ask). The second is fixed in code after this build; it and the deep-link tap still need verifying on Android. |
| iOS | Expo Go (SDK 58) | Runs on iPhone via Expo Go. An installable iOS build needs a paid Apple Developer account. |

## Store readiness (build config)

`app.json` already carries what a store build needs: app name, bundle ID / package `com.voltway.shop`, version and build numbers, icon, splash, light UI, Android `POST_NOTIFICATIONS`, `ITSAppUsesNonExemptEncryption: false`, and an iOS privacy manifest declaring product interaction and device ID for analytics, not linked to identity and not used for tracking. `eas.json` has development, preview and production profiles. What's left needs paid accounts (Apple Developer Program, Google Play Console).

## Notes

- Bike images are vector illustrations tinted to the selected colour, so the picture always matches the variant. Production would use licensed studio photography per colour.
- Checkout, accounts, a backend, remote push and price alerts are out of scope.
