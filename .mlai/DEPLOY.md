# Build and release

## Web
```
npm run build      # vendor-ocr + tsc -b + vite build, output in dist/
```

## Reader assets (OCR engine)
- Web/PWA: `scripts/vendor-ocr.mjs` writes `public/tessdata/eng.traineddata.gz` plus
  `public/tesseract/*.wasm.gz`; `public/sw.js` caches them and decompresses the cores.
- APK: `android/app/build.gradle.kts` excludes `**/*.gz` and `sw.js`, so the app packs the
  raw `eng.traineddata` only.
- `src/lib/ocr.ts` must never hardcode `gzip: true`. `langIsGzipped()` probes
  `/tessdata/eng.traineddata.gz` with a plain GET (a Range header fails through the service
  worker), checks the gzip magic bytes, and picks the extension from the answer. Asking for
  the wrong name throws "Network error while fetching ...traineddata.gz" and the reader never
  starts — that was the 1.3.2 APK failure, fixed in 1.3.3.

## Android APK (signed release)
Gradle 8.11.1 lives at `/vercel/sandbox/tools/gradle-8.11.1`, the SDK at
`/vercel/sandbox/tools/android-sdk`. `ANDROID_USER_HOME` must point at
`/vercel/sandbox/tools/android-user-home`: without it the build fails with
`/home/runner/.android: Read-only file system`.

```
export ANDROID_HOME=/vercel/sandbox/tools/android-sdk
export ANDROID_SDK_ROOT=$ANDROID_HOME
export ANDROID_USER_HOME=/vercel/sandbox/tools/android-user-home
export GRADLE_USER_HOME=/vercel/sandbox/tools/gradle-home
/vercel/sandbox/tools/gradle-8.11.1/bin/gradle -p android assembleRelease --no-daemon --console=plain
```

The `syncWebAssets` task copies `dist/` into the APK, so run `npm run build`
first. Output: `android/app/build/outputs/apk/release/app-release.apk`.

Publish it to `public/download/CardCrate-<versionName>.apk` and overwrite
`public/download/CardCrate-release.apk`. Version comes from
`android/app/build.gradle.kts` (`versionName`). Verify with
`build-tools/35.0.0/apksigner verify -v` — it is signed with the v2 scheme only.
After publishing, run `npm run build` again so `dist/download/` lists the new file.
