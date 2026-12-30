import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Die Oberfläche liegt nur einmal im Repo, in ../hieper, und wird beim Bauen übernommen.
val webAssets = tasks.register<Sync>("webAssets") {
    from(rootDir.resolve("../hieper")) { exclude("test", "tools", "README.md", "package.json", "sw.js", "node_modules") }
    into(layout.buildDirectory.dir("web/www"))
}

// Adresse der Web-App fürs Zusammenspielen. Steht nur in local.properties, nicht im Repository.
val site = Properties().apply { rootDir.resolve("local.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) } }.getProperty("hieper.site", "")

android {
    buildFeatures { buildConfig = true }
    namespace = "de.hieper.app"
    compileSdk = 36
    defaultConfig {
        applicationId = "de.hieper.app"
        minSdk = 33
        targetSdk = 36
        versionCode = 15
        buildConfigField("String", "SITE", "\"$site\"")
        versionName = "2.3"
    }
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("web"))
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    testOptions.unitTests.isIncludeAndroidResources = true
}
kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }
tasks.named("preBuild") { dependsOn(webAssets) }

dependencies {
    implementation(project(":core"))
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("com.google.android.gms:play-services-wearable:19.0.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.16")
}
