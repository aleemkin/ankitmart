import java.util.Base64
import java.util.Properties

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// The Firebase project, for phone login, push notifications and crash reports. Without the file the
// app builds and runs, but nobody can log in (see lib/core/device/firebase.dart).
if (file("google-services.json").exists()) {
    apply(plugin = "com.google.gms.google-services")
    apply(plugin = "com.google.firebase.crashlytics")
}

// The Play Store upload key: android/key.properties (never committed).
val keyFile = rootProject.file("key.properties")
val uploadKey = Properties().apply { if (keyFile.exists()) keyFile.inputStream().use { load(it) } }

android {
    namespace = "com.ankitmart.app"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        // Google Play fixes this for good at the first upload.
        applicationId = "com.ankitmart.app"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (keyFile.exists()) {
            create("upload") {
                storeFile = rootProject.file(uploadKey.getProperty("storeFile"))
                storePassword = uploadKey.getProperty("storePassword")
                keyAlias = uploadKey.getProperty("keyAlias")
                keyPassword = uploadKey.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            // Without the upload key, release builds are signed for testing only; Play refuses them.
            signingConfig = signingConfigs.getByName(if (keyFile.exists()) "upload" else "debug")
        }
    }
}

// A build signed for Play must have its settings: without them it builds, but can't reach the shop.
if (keyFile.exists()) {
    val hasFirebase = file("google-services.json").exists()
    val dartDefines = providers.gradleProperty("dart-defines").orElse("")
    val checkReleaseSettings = tasks.register("checkReleaseSettings") {
        doLast {
            // Flutter passes each KEY=VALUE as base64, with commas in between.
            val settings = dartDefines.get().split(",").filter { it.isNotEmpty() }
                .map { String(Base64.getDecoder().decode(it)) }
            // Only the origin: the app adds the path itself, such as /admin.
            val origin = Regex("(API_URL|WEBSITE_URL)=https://[^/]+")
            if ("FIREBASE=true" !in settings || settings.count { origin.matches(it) } != 2) {
                throw GradleException(
                    "Add --dart-define-from-file=env.json, with FIREBASE true, and API_URL and " +
                        "WEBSITE_URL with https:// and without a slash at the end (see env.example.json)."
                )
            }
            if (!hasFirebase) {
                throw GradleException("android/app/google-services.json is missing (see docs/deployment.md).")
            }
        }
    }
    tasks.matching { it.name == "preReleaseBuild" }.configureEach { dependsOn(checkReleaseSettings) }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}
