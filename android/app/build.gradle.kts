plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

// En GitHub Actions se pasa el número de ejecución como versión.
val appVersionCode = (findProperty("appVersionCode") as String?)?.toInt() ?: 1
// Token de solo lectura para buscar actualizaciones en GitHub Releases (repositorio privado).
val updateToken = System.getenv("UPDATE_TOKEN") ?: ""
val updateRepo = System.getenv("UPDATE_REPO") ?: "619angel16/ondas"

android {
    namespace = "app.ondas"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.ondas"
        minSdk = 26
        targetSdk = 35
        versionCode = appVersionCode
        versionName = "1.0.$appVersionCode"

        buildConfigField("String", "UPDATE_REPO", "\"$updateRepo\"")
        buildConfigField("String", "UPDATE_TOKEN", "\"$updateToken\"")
    }

    // App de uso personal: una clave fija en el repo (privado) para que cada
    // versión nueva se instale encima de la anterior sin desinstalar.
    signingConfigs {
        create("ondas") {
            storeFile = file("ondas.keystore")
            storePassword = "ondas-personal"
            keyAlias = "ondas"
            keyPassword = "ondas-personal"
        }
    }

    buildTypes {
        debug {
            signingConfig = signingConfigs.getByName("ondas")
        }
        release {
            signingConfig = signingConfigs.getByName("ondas")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    testOptions {
        unitTests.isReturnDefaultValues = true
        unitTests.isIncludeAndroidResources = true
        unitTests.all {
            it.testLogging {
                events("started", "passed", "failed"); showStandardStreams = true
                exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
            }
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons.extended)
    implementation(libs.media3.exoplayer)
    implementation(libs.media3.session)

    testImplementation(libs.junit)
    testImplementation("org.json:json:20240303")
    testImplementation(libs.robolectric)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.compose)
    testImplementation(platform(libs.androidx.compose.bom))
    testImplementation(libs.androidx.ui.test.junit4)
    debugImplementation(libs.androidx.ui.test.manifest)
    debugImplementation(libs.androidx.ui.tooling)
}

// Robolectric descarga su imagen de Android al ejecutar las pruebas de interfaz. Si la red no
// lo permite, se puede bajar a mano y pasar la carpeta con ROBOLECTRIC_DEPS_DIR.
tasks.withType<Test>().configureEach {
    // Cada clase de pruebas en su propia JVM: Robolectric reutiliza el cargador de clases entre clases con
    // la misma configuración, y el Conductor (un singleton con ExoPlayer) quedaría atado a los hilos de la
    // prueba anterior, ya parados, con lo que la siguiente se colgaba.
    forkEvery = 1
    // Robolectric pinta pantallas enteras con las escenas: 512 MB (lo de serie) no alcanza.
    maxHeapSize = "3g"
    System.getenv("ROBOLECTRIC_DEPS_DIR")?.let { dir ->
        systemProperty("robolectric.offline", "true")
        systemProperty("robolectric.dependency.dir", dir)
    }
}
