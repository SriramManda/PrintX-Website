# PrintX for Android (Web / PWA Prototype)

Free, offline-capable mobile **Web / PWA prototype** of **PrintX** mirroring your Windows **`PrintXCore`** billing defaults (`₹2.00` B&W, `₹10.00` Color, `INR`, 6 default shop services).

- **Live Demo:** https://printxwebsite-delta.vercel.app/android/
- **Open on Android:** Open the link above in Chrome and tap **⋮ → Add to Home screen** for an app-like experience.

## Included Screens
- **Home (Dashboard)** — Today's revenue, print jobs, service sales, quick actions, and simulated job button.
- **Prints (Print Log)** — Add print jobs, live cost preview, toggle B&W / Color to recalculate cost, delete entries.
- **Services** — One-tap billing for Photocopy, Color Copy, Lamination, Scan, Spiral Binding, Passport Photo + custom services.
- **Reports** — All-time revenue, B&W vs Color page breakdown, properly escaped CSV export, and data reset.
- **Settings** — Shop name, B&W price, Color price, and currency (`INR`, `USD`, `EUR`, `GBP`).

## Verified QA Fixes
- Fixed local timezone date key formatting (`YYYY-MM-DD`) so India (`UTC+5:30`) midnight rollover tracks today's jobs accurately.
- Fixed stale **Estimated Cost** preview after submitting a print job.
- Fixed nested `localStorage` settings merge and added safe CSV quoting with `URL.revokeObjectURL`.
- Polished singular/plural item count (`1 item` / `2 items`) and consistent `B&W` badge labels.

## Wrapping into a Native APK Later
- Wrap this folder with **Capacitor** (`@capacitor/android`) in Android Studio, **or**
- Port to **Kotlin + Jetpack Compose + Room (SQLite)** with an Android Foreground Service for direct Wi-Fi/IPP printer detection.
