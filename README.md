# Grove

[Use Grove in your browser](https://syedmuhammadimad.github.io/grove-mobile/) · [Download Grove 0.9.5 for Android (APK)](https://github.com/SyedMuhammadImad/grove-mobile/releases/download/v0.9.5-preview/Grove-0.9.5-android.apk) · [Release notes](https://github.com/SyedMuhammadImad/grove-mobile/releases/tag/v0.9.5-preview)

Grove is a focus timer. Finish a session to grow a tree. Your progress stays on your device by default.

## Start a session

1. Open **Focus**. Tap **Start focus** for 25 minutes, or change the time first.
2. To plan your week, tap **Set a weekly goal**. Enter an activity such as Programming, choose the hours and minutes, and save.
3. Grove splits the time left through Sunday. A 9-hour goal on Monday starts at 1 hour 18 minutes. After 25 minutes of Programming, you have 53 minutes left for the day. Other activities do not count toward this goal.
4. Check **Forest** for your trees and **Progress** for your totals. Find saved timers, notes, tree choices and breathing exercises under **More options**.

## Android preview

[Quiet mode](QUIET-MODE.md) lets you silence app alerts during focus timers on Android 10 and later. Open **Focus → Quiet mode** for setup. Choose exceptions in Android settings. Alerts vary by device and physical phone verification is pending.

Use the download link above. Keep Play Protect enabled. Version 0.9.5 uses the same release certificate as 0.9.4 and 0.9.3. The 0.9.1 preview used a different certificate, so export and verify your progress before migrating from it. The Android preview has no app or website blocking. Screen-time reporting is optional. The web and Android apps have separate local storage.

## How recommendations work

A small statistical model runs on the device. It groups recent outcomes by intention, weekday and start hour, and smooths sparse completion rates toward your overall baseline. The duration estimate uses the median of successful sessions, rounded to five minutes. Journal text is excluded.

Progress needs at least five eligible sessions and three completions. The Focus screen offers a one-tap plan only when a recurring time has stronger evidence and beats your baseline. Applying a plan prepares the next timer. You decide when to start. Saved presets are independent.

## Data and permissions

The default build works offline without an account. Keep a private backup before changing devices. Exported files can contain personal notes. Android usage reports require separate Usage Access. Selected screen-time information stays outside the prediction model. Optional online features require a separately configured backend and sign-in. Enabling cloud backup can transfer your session history and journal entries. Review your local data before enabling it.

## Run from source

Use Node.js 24 and npm. Run these commands from the project root.

```sh
npm ci --no-audit --no-fund
npm run check
```

For Android, install JDK 21, the Java 17 toolchain and Android SDK 36, Build Tools 35.0.0 and 36.0.0, CMake 3.22.1 and NDK 27.1.12297006. Run `npm run android` with a test device or emulator. Use a short Gradle cache path on Windows. The custom native modules require a native build.

For iPhone, use macOS with Xcode and CocoaPods. Run `npx expo prebuild --platform ios --no-install`, install pods in ios and open the generated workspace. Configure signing for Grove, GroveMonitor, GroveReport and GroveWidgets. All four share the App Group. The app, monitor and report require Family Controls. Native signing, permission prompts, background behavior and physical phone testing remain pending.

The repository includes the dependency patches and upstream notices in vendor and security. The Expo license is retained in LICENSE. Spanish and Urdu coverage is partial.
