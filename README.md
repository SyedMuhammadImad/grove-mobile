# Grove

Grove is a React Native focus timer for Android and iPhone. Choose an intention, start a session and grow a virtual forest. Use your history to plan the next session.

## First session

1. Choose a Student, Professional or Creator routine. Adjust its duration and timer mode, or use the countdown directly.
2. Optionally select apps to shield during focus. Review the selection before granting native permissions. Android uses Accessibility for app protection. iPhone uses Screen Time.
3. Start the timer. Add a reflection when you finish. Check Insights to see the weekly and monthly totals.
4. In Settings, mix offline audio layers and save a preset. Open Mindful Space for a guided breathing break.

## How recommendations work

A small statistical model runs on the device. It groups recent outcomes by intention, weekday and start hour, and smooths sparse completion rates toward your overall baseline. The duration estimate uses the median of successful sessions, rounded to five minutes. Journal text is excluded.

Insights needs at least five eligible sessions and three completions. The Focus screen offers a one-tap plan only when a recurring time has stronger evidence and beats your baseline. Applying a plan prepares the next timer. You decide when to start. Saved presets are independent.

## Data and permissions

The default build works offline without an account. Keep a private backup before changing devices. Exported files can contain personal notes. Android usage reports require separate Usage Access. Selected screen-time information stays outside the prediction model. Optional online features require a separately configured backend and sign-in. Enabling cloud backup can transfer your session history and journal entries. Review your local data before enabling it.

## Run from source

Use Node.js 24 and npm. From the extracted project root run:

```sh
npm ci --no-audit --no-fund
npm run check
```

For Android, install JDK 21, the Java 17 toolchain and Android SDK 36, Build Tools 35.0.0 and 36.0.0, CMake 3.22.1 and NDK 27.1.12297006. Run `npm run android` with a test device or emulator. Use a short Gradle cache path on Windows. The custom native modules require a native build.

For iPhone, use macOS with Xcode and CocoaPods. Run `npx expo prebuild --platform ios --no-install`, install pods in ios and open the generated workspace. Configure signing for Grove, GroveMonitor, GroveReport and GroveWidgets. All four share the App Group. The app, monitor and report require Family Controls. Native signing, permission prompts, background behavior and physical phone testing remain pending.

The repository includes the dependency patches and upstream notices in vendor and security. The Expo license is retained in LICENSE. Spanish and Urdu coverage is partial.
