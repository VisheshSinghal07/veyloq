// Phones without a camera can still install the app: the Play Store would otherwise hide it from them.
const { withAndroidManifest } = require("expo/config-plugins");

module.exports = (config) =>
  withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const features = (manifest["uses-feature"] ??= []);
    for (const name of ["android.hardware.camera", "android.hardware.camera.autofocus"]) {
      if (!features.some((f) => f.$["android:name"] === name)) features.push({ $: { "android:name": name, "android:required": "false" } });
    }
    return mod;
  });
