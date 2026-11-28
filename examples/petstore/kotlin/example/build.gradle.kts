plugins {
    kotlin("jvm") version "2.0.21"
    kotlin("plugin.serialization") version "2.0.21"
    application
}

kotlin {
    jvmToolchain(17)
}

// The generated SDK is compiled into this module from ../sdk.
sourceSets {
    main {
        kotlin.srcDirs("src/main/kotlin", "../sdk")
    }
}

dependencies {
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.9.0")
    implementation("org.jetbrains.kotlinx:kotlinx-datetime:0.6.1")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
}

application {
    mainClass.set("com.example.petstoreapp.MainKt")
}
