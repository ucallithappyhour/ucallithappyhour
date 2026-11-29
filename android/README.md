# U Call It Happy Hour for Android

This project opens the existing U Call It Happy Hour service in a Trusted Web Activity (TWA). It uses the website's artist profiles, accounts, catalogs, gigs, requests, and database rather than maintaining a second backend.

## Build

Requirements: JDK 17 or newer, Android SDK platform 36, and Android build tools 36.0.0. Point `ANDROID_HOME` at your installed SDK or set `sdk.dir` in the ignored `local.properties` file.

```sh
cd android
./gradlew assembleDebug bundleRelease lintRelease
```

Outputs:

- `app/build/outputs/apk/debug/app-debug.apk`: installable test app, package `com.ucallithappyhour.app.debug`, launcher name **U Call It Test**.
- `app/build/outputs/bundle/release/app-release.aab`: production bundle, package `com.ucallithappyhour.app`. It is **unsigned** unless all signing variables below are set. An unsigned bundle cannot be uploaded to Play.

The test APK does not replace a future Play installation. No production signing private key is included in this repository.

## Release signing

Configure an owner-controlled upload keystore and set all four environment variables:

```text
UCIHH_UPLOAD_KEYSTORE=/absolute/path/to/upload-keystore.jks
UCIHH_UPLOAD_STORE_PASSWORD=<keystore password>
UCIHH_UPLOAD_KEY_ALIAS=<key alias>
UCIHH_UPLOAD_KEY_PASSWORD=<key password>
```

Then rerun `./gradlew bundleRelease`. Keep the keystore and its recovery information in a durable private location. Do not put passwords in Gradle files, command arguments, or Git. Keystores, local SDK paths, APKs, and bundles are ignored by Git.

Choose Google Play App Signing during Play setup. Google Play's **app signing certificate** signs the version customers install; the upload certificate only authenticates uploads. These certificates may differ.

## Verify the website-to-app link

After Google Play supplies the app signing SHA-256 certificate fingerprint:

1. Copy the real **app signing** fingerprint into `sha256Fingerprints` in `app-link-config.json`.
2. Deploy the website changes so `https://www.ucallithappyhour.com/.well-known/assetlinks.json` returns that statement directly, with HTTP 200 and JSON content type.
3. Test the app installed through a Play test track. The browser toolbar should disappear after successful verification.

Until configured, the endpoint deliberately returns `[]`, granting no Android application ownership. The debug APK has a different package and certificate and normally opens as a Custom Tab with browser controls. Do not add temporary debug signing certificates to the production domain just to hide those controls.

The trusted origin is only `https://www.ucallithappyhour.com`. Third-party artist sites and payment sites retain their normal browser security UI. No origin verification or browser safeguard is disabled. The app requests no camera, contacts, precise location, or notification permission. It does not add an advertising SDK or a new analytics service.

## Maintain

The native project was generated with GoogleChromeLabs Bubblewrap **1.28.0**, then updated to Android Gradle Plugin **8.12.2** and Gradle **8.13**. It uses Android Browser Helper **2.8.0**, minimum Android API **24**, and target/compile API **36**. The wrapper validates the Gradle distribution SHA-256 checksum.

`twa-manifest.json` records the source configuration. Regenerating with Bubblewrap overwrites the native project: reapply the build, signing, repository, manifest, and lint changes documented here and review the diff before committing. Website changes normally reach installed TWA users without a new native release, but native configuration changes require a new version code and store build.

The PWA installer recognizes a verified Android app launch and suppresses redundant installation prompts. Website and iOS installation continue to work normally.

## Before publishing

See [release-checklist.md](../docs/google-play/release-checklist.md). Business verification, actual Play signing fingerprints, payment-policy handling, privacy/deletion disclosures, Play declarations, and Android device testing must be completed before release. This project is app preparation, not proof of Play approval.

## Upstream notices

Generated Java, Gradle, XML, and wrapper templates retain Google's Apache-2.0 notices. Bubblewrap: https://github.com/GoogleChromeLabs/bubblewrap. Android Browser Helper: https://github.com/GoogleChrome/android-browser-helper. Gradle: https://gradle.org.
