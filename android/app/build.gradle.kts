plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val syncWebAssets by tasks.registering(Copy::class) {
    from(rootProject.file("../web"))
    exclude("*.apk")
    into(layout.projectDirectory.dir("src/main/assets/www"))
}

tasks.named("preBuild") {
    dependsOn(syncWebAssets)
}

android {
    namespace = "com.kongeskog.turtlelevel"
    compileSdk = 35
    buildToolsVersion = "34.0.0"

    defaultConfig {
        applicationId = "com.kongeskog.turtlelevel"
        minSdk = 31
        targetSdk = 31 // Matches Mudita Kompakt Android 12 & runs on all modern Android 12-16 devices
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        val localKeystore = rootProject.file("release.keystore")
        if (localKeystore.exists()) {
            create("local") {
                storeFile = localKeystore
                storePassword = project.findProperty("RELEASE_STORE_PASSWORD") as String? ?: "turtlelevelsupreme"
                keyAlias = project.findProperty("RELEASE_KEY_ALIAS") as String? ?: "turtlelevel"
                keyPassword = project.findProperty("RELEASE_KEY_PASSWORD") as String? ?: "turtlelevelsupreme"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.findByName("local") ?: signingConfigs.getByName("debug")
        }
        debug {
            applicationIdSuffix = ".debug"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    lint {
        disable += "ExpiredTargetSdkVersion"
    }
}

dependencies {
    // Pure Android framework + Kotlin stdlib = blazing fast startup & tiny <300KB APK!
}
