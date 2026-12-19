# AIO Place

AIO Place brings savings goals, a calendar, and focus tools together in one personal dashboard. Made to learn native react along the way and is probably gonna be my passion project till I'm done with it. This is a current work in progress so report any issues in the issues tab if you see one. I'm fairly new to github so it might take a while for me to fix these problems and push some changes.

*note: as mentioned before this project is used to learn native react and typescript, tho this project still used AI. But it is more heavily assisted rather than the actual AI writing it. I tried my best to make the project human written as much as possible to somewhat learn a few things about the back-end of Application Development. Shout out to Sir Harry for teaching the basics of Android Studio so i can compile this messy project into a ARM apk format

## Features

- Track savings funds with custom targets, contributions, progress, deadlines, and a pinned goal. Choose an icon for each goal and organize goals into named, collapsible groups.
- Edit or delete goals and events, and add or withdraw savings without taking out more than a fund holds.
- Plan events on a real month calendar, set times with hour, minute, and AM/PM controls, link dates to fund deadlines, and mark items complete.
- Opt in to a reminder ten minutes before a plan and a separate alert at its start time. Muting the early reminder does not cancel the start alert. Android may require notification and exact-alarm access in Settings; alerts still follow system sound and Do Not Disturb settings.
- Use a configurable focus timer or stopwatch, with pause/resume and lap timing.
- See total savings, today's agenda, pinned-goal progress, and focus status from the dashboard.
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

- Optional scheduling for focus sessions.
- Widgets, additional notification controls, and further accessibility and interface improvements.

If you want to recommend a feature you want to implement in this. Please pm me in discord @musicbyjinyx
