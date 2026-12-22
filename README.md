# AIO Place

AIO Place brings savings goals, a calendar, task boards, and notes together in one personal dashboard. It is a work in progress; please report any issues in the repository's Issues tab.

*note: as mentioned before this project is used to learn native react and typescript, tho this project still used AI. But it is more heavily assisted rather than the actual AI writing it. I tried my best to make the project human written as much as possible to somewhat learn a few things about the back-end of Application Development. Shout out to Sir Harry for teaching the basics of Android Studio so i can compile this messy project into a ARM apk format

## Features

- Track savings funds with custom targets, contributions, progress, deadlines, and a pinned goal. Choose an icon for each goal and organize goals into named, collapsible groups.
- Edit or delete goals and events, and add or withdraw savings without taking out more than a fund holds.
- Organize work into named task lists, set priorities and due times, check items off, and see completion progress for each list.
- Set task deadlines only when needed, and write, search, format, and pin notes in a dedicated full-page editor with live word/character counts and an unsaved-changes prompt; optionally schedule a note or task to create a linked calendar entry.
- Plan events on a real month calendar, set times with hour, minute, and AM/PM controls, link dates to fund deadlines, tasks, and notes, and mark items complete.
- Open settings from the dashboard gear icon, then rearrange or hide dashboard sections, choose a detailed or compact grid layout, and select a light, soft-dark, or dark theme.
- Format notes with headings, emphasis, lists, checklists, and inline code, then preview the result.
- Opt in to a reminder ten minutes before a plan. On Android, the start-time alarm uses an exact alarm and keeps ringing and vibrating until stopped from its full-screen alarm or notification. Muting the early reminder does not cancel the start alarm.
- On Android 12 and later, allow exact alarms in system Settings; notification permission is also required. Android's alarm sound and vibration can still be affected by device settings, Do Not Disturb, or manufacturer battery restrictions. iOS uses standard scheduled notifications and cannot guarantee continuous background ringing until dismissed.
- See total savings, today's agenda, task progress, pinned-goal progress, and recent notes from the dashboard.
- Keep your data on this device with AsyncStorage. Data is not synced to an account or cloud service.

Money is displayed in Philippine pesos (PHP). Contribution shortcuts use peso-friendly amounts.
*note i will implement a feature to be able to change the currency, but for now I'm sticking to my country's currency :) 

## Run locally

```bash
npm install
npm run web
```

For the Expo development menu and native targets, run `npm start`.

## Build an Android APK

Install Android Studio with its Android SDK and a Java 17 JDK, then run these commands from the project root:

```bash
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Install the self-contained APK at `android/app/build/outputs/apk/release/app-release.apk`. A debug APK skips bundling JavaScript and requires Metro to be running, so it will remain on the splash screen when installed by itself. The generated release build uses the local debug key for convenient testing and updates; configure a private release keystore before distributing through Google Play.

## Planned things

- Widgets, additional notification controls, and further accessibility and interface improvements.

If you want to recommend a feature you want to implement in this. Please pm me in discord @musicbyjinyx
