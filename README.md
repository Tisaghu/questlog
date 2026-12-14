# Questlog

Personal productivity RPG for Android. The full feature spec and build prompt is in [SPEC.md](SPEC.md).

## Download & install (Android)
1. Open the **[latest release](https://github.com/Tisaghu/questlog/releases/latest)** on your phone and tap **Questlog.apk**.
2. Open the downloaded file. If Android asks, allow your browser to "install unknown apps".
3. **To update**, download the newest release the same way and install it over the old one. Your data stays.

Everything (your hero, tasks, timers, and so on) is stored only on your phone and is never uploaded anywhere.
Back up now and then with Hero → ⚙️ Settings → Backup.

## Build the APK
```
powershell -ExecutionPolicy Bypass -File build-apk.ps1
```
Output: `Questlog.apk` in this folder. The toolchain (JDK 21 and the Android SDK) lives in `%USERPROFILE%\AndroidDev`.

## Install on the Pixel
- **USB:** turn on Developer options and USB debugging, plug the phone in, then run
  `%USERPROFILE%\AndroidDev\sdk\platform-tools\adb install -r Questlog.apk`
- **No cable:** copy `Questlog.apk` to the phone (Drive, email, etc.), open it and allow "install unknown apps".

Your data lives on the phone. Use Hero → ⚙️ → Export now and then to back it up.

## Develop in the browser
`npm run dev`, then open `http://localhost:5173/#tab=hero&seed` to load sample data (dev builds only).

## Stack
React + TypeScript + Vite + zustand, wrapped with Capacitor 7. The native plugin for the live timer
notification is at `android/app/src/main/java/com/questlog/app/TimerNotificationPlugin.java`.
Note: Capacitor 7 is pinned because Capacitor 9 needs Node 24, and this machine has Node 22.1.
