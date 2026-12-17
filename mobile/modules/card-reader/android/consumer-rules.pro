# ML Kit finds these classes by name while the app runs, so the release shrinker must not touch them.
-keep class com.google.mlkit.** { *; }
-keep class com.google.android.gms.internal.mlkit_** { *; }
