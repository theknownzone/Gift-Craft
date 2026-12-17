import java.util.Properties
import org.gradle.api.tasks.Sync

plugins {
  id("com.android.application")
}

val keystoreProps = Properties().apply {
  val file = rootProject.file("keystore.properties")
  if (file.exists()) file.inputStream().use { load(it) }
}

android {
  namespace = "app.mlai.cardcrate"
  compileSdk = 35

  defaultConfig {
    applicationId = "app.mlai.cardcrate"
    minSdk = 26
    targetSdk = 34
    versionCode = 21
    versionName = "1.3.17"
  }

  signingConfigs {
    if (keystoreProps.getProperty("storeFile") != null) {
      create("release") {
        storeFile = file(keystoreProps.getProperty("storeFile"))
        storePassword = keystoreProps.getProperty("storePassword")
        keyAlias = keystoreProps.getProperty("keyAlias")
        keyPassword = keystoreProps.getProperty("keyPassword")
      }
    }
  }

  buildTypes {
    debug {
      applicationIdSuffix = ".jacket2"
      versionNameSuffix = "-jacket2"
    }
    release {
      isMinifyEnabled = false
      isShrinkResources = false
      signingConfig = signingConfigs.findByName("release")
    }
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }

  androidResources {
    noCompress += listOf("woff2", "traineddata", "tflite", "wasm")
  }
}

dependencies {
  implementation("androidx.webkit:webkit:1.12.1")
}

// The WebView shell ships the production web build, so the wallet opens with no
// network at all. Sync (not Copy) removes hashed files left by earlier builds.
val webDist = rootProject.projectDir.parentFile.resolve("dist")
val syncWebAssets = tasks.register<Sync>("syncWebAssets") {
  from(webDist) {
    // The native shell never registers the service worker: assets are already
    // bundled, and a cache-first SW would pin an old build after an update.
    exclude("sw.js", "**/*.map")
    // The download folder holds the built APK itself; never pack it inside.
    exclude("download/**")
    // The .gz engine twins are for the service worker's slow-link path; the
    // merger rejects them as duplicates and the shell loads the raw files.
    exclude("**/*.gz")
  }
  into(layout.projectDirectory.dir("src/main/assets"))
}

tasks.named("preBuild") { dependsOn(syncWebAssets) }
