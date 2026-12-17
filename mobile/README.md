# VEYLOQ mobile

Expo (React Native) app: the website's dashboard, an NFC card writer and a how-to.

NFC needs native code, so this does not run in Expo Go.

```
npm install
npx expo run:android --variant release   # phone connected with USB debugging on
```

The APK is written to `android/app/build/outputs/apk/release/`. It is signed with the debug key: fine for
your own phones, not for the Play Store. iPhone needs a Mac or EAS, and a paid Apple developer account for NFC.

`EXPO_PUBLIC_SITE_URL` points the app at another copy of the site.

On Windows the build fails with "Filename longer than 260 characters" in a deeply nested folder. Copy this
folder (without `node_modules` and `android`) somewhere short such as `C:\vqb` and build there. Use the
JDK that comes with Android Studio (`C:\Program Files\Android\Android Studio\jbr`) as `JAVA_HOME`.

If it still fails on a long path in `react-native-safe-area-context`, add this to the generated
`android/app/build.gradle` in that short copy:

    android { externalNativeBuild { cmake { buildStagingDirectory "C:/vqb/x" } } }

If the compiler runs out of memory, add `--max-workers=2` to the `gradlew assembleRelease` command.

## The download on the website

The landing page offers `public/downloads/veyloq.apk` (not in git). After a release build,
sign it with the private key in `%USERPROFILE%\veyloq-signing`, then deploy:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\build-tools\<version>\apksigner.bat" sign --ks "$env:USERPROFILE\veyloq-signing\veyloq-release.jks" --ks-key-alias veyloq --ks-pass "file:$env:USERPROFILE\veyloq-signing\password.txt" --out public\downloads\veyloq.apk <path to app-release.apk>
```

Build with `-PreactNativeArchitectures=arm64-v8a` to keep the file near 21 MB. Raise `version`
and `android.versionCode` in `app.json` for each new release. Back up the signing folder:
without it, people who installed the app cannot update it.
