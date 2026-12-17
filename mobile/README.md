# VEYLOQ phone app

A native app for owners: sign in, see visits, share pages and their QR codes, write NFC cards, edit
details and keep contacts (including scanned paper cards). It talks to the same database as the
website, under the same access rules. Gallery, documents, team cards, colours and saved pages are
edited on the website.

| Folder | What is in it |
|---|---|
| `App.tsx` | Start-up animation, tab bar and screen transitions |
| `src/screens/` | One file for each screen |
| `src/ui.tsx` | Buttons, fields, sheets, popups, icons and motion |
| `src/data.tsx` | Loading and saving |
| `src/card.ts` | NFC reading and writing |
| `modules/card-reader/` | Reads the writing on a scanned paper card (Google ML Kit, on the phone) |
| `src/config.ts` | Website and database addresses (public values) |

## Run and check

```powershell
npm install
npx tsc --noEmit
npx expo run:android
```

`EXPO_PUBLIC_SITE_URL`, `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` override the
live addresses, for testing against a local database. Google sign-in is not in the app.

## Building on this Windows computer

The folder path in OneDrive is too long for the Android build, so build from a short copy
(`C:\vqb`), with `ANDROID_HOME` set and Android Studio's Java. After `npx expo prebuild -p android`
add this to the end of `android/app/build.gradle`:

```
android { externalNativeBuild { cmake { buildStagingDirectory "C:/vqb/x" } } }
```

Then, in `android`:

```powershell
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=2
```

## The download on the website

The landing page offers `public/downloads/veyloq.apk` (not in git). Sign the release build with the
private key in `%USERPROFILE%\veyloq-signing`, then deploy:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\build-tools\<version>\apksigner.bat" sign --ks "$env:USERPROFILE\veyloq-signing\veyloq-release.jks" --ks-key-alias veyloq --ks-pass "file:$env:USERPROFILE\veyloq-signing\password.txt" --out public\downloads\veyloq.apk <path to app-release.apk>
```

Raise `version` and `android.versionCode` in `app.json` for each new release. Back up the signing
folder: without it, people who installed the app cannot update it.
