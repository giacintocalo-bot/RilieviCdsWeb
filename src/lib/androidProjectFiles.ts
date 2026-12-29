export interface AndroidSourceFile {
  path: string;
  phase: 1 | 2 | 3 | 4 | 5;
  title: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'markdown' | 'shell';
  content: string;
}

export const ANDROID_PHASES = [
  {
    phase: 1 as const,
    title: 'Fase 1 · Moduli, Room DB e Tema',
    summary: 'Gradle root/app (API 26+), Manifest, Converters, entità Room, DAO, Repository e tema Material 3 ad alto contrasto.',
  },
  {
    phase: 2 as const,
    title: 'Fase 2 · Foto con CameraX',
    summary: 'Scatto da fotocamera CameraX e galleria, memoria privata (filesDir), geotag e compressione JPEG per il PDF.',
  },
  {
    phase: 3 as const,
    title: 'Fase 3 · GPS e Geocoding',
    summary: 'Fused Location Provider ad alta precisione, avvisi GPS spento/scarsa precisione e Geocoder offline-safe.',
  },
  {
    phase: 4 as const,
    title: 'Fase 4 · Report PDF A4 e Schermate',
    summary: 'PdfDocument A4 2×2 con intestazione/logo, ViewModel MVVM e schermate Compose (Elenco, Modulo, Anteprima).',
  },
  {
    phase: 5 as const,
    title: 'Fase 5 · Invio, Sicurezza e Installazione PC',
    summary: 'FileProvider, Email, WhatsApp/Business, BiometricPrompt, MainActivity, script USB/ADB (.bat / .sh) e guida APK.',
  },
];

export const ANDROID_PROJECT_TREE = `RilievoCdS/
├── settings.gradle.kts
├── build.gradle.kts
├── gradle.properties
├── gradle/wrapper/gradle-wrapper.properties
├── installa_su_dispositivo.bat        (Windows USB/ADB)
├── installa_su_dispositivo.sh         (macOS/Linux USB/ADB)
├── README_APK.md                      (Guida PC → Telefono)
└── app/
    ├── build.gradle.kts
    └── src/main/
        ├── AndroidManifest.xml
        ├── res/
        │   ├── drawable-nodpi/ic_launcher_foreground.png
        │   ├── mipmap-anydpi-v26/
        │   │   ├── ic_launcher.xml
        │   │   └── ic_launcher_round.xml
        │   ├── mipmap-mdpi..xxxhdpi/ (ic_launcher.png + ic_launcher_round.png)
        │   ├── values/ic_launcher_background.xml
        │   └── xml/file_paths.xml
        └── java/it/polizia/rilievocds/
            ├── RilievoCdsApp.kt
            ├── MainActivity.kt
            ├── data/
            │   ├── local/
            │   │   ├── AppDatabase.kt
            │   │   ├── Converters.kt
            │   │   ├── dao/AccertamentoDao.kt
            │   │   └── entity/
            │   │       ├── AccertamentoEntity.kt
            │   │       ├── FotoAccertamentoEntity.kt
            │   │       └── ImpostazioniStore.kt
            │   └── repository/AccertamentoRepository.kt
            ├── util/
            │   ├── PhotoStorageManager.kt
            │   ├── GpsLocationHelper.kt
            │   ├── PdfReportGenerator.kt
            │   ├── ShareHelper.kt
            │   └── BiometricAuthHelper.kt
            └── ui/
                ├── theme/HighContrastTheme.kt
                ├── viewmodel/AccertamentiViewModel.kt
                └── screens/
                    ├── ElencoScreen.kt
                    ├── FormAccertamentoScreen.kt
                    ├── CameraCaptureScreen.kt
                    └── AnteprimaReportScreen.kt`;

export const ANDROID_SOURCE_FILES: AndroidSourceFile[] = [
  {
    path: 'settings.gradle.kts',
    phase: 1,
    title: 'Configurazione root Gradle',
    language: 'gradle',
    content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "RilievoCdS"
include(":app")`,
  },
  {
    path: 'build.gradle.kts',
    phase: 1,
    title: 'Plugin root Gradle (AGP, Kotlin, Compose, KSP)',
    language: 'gradle',
    content: `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
    id("com.google.devtools.ksp") version "2.0.21-1.0.27" apply false
}`,
  },
  {
    path: 'gradle.properties',
    phase: 1,
    title: 'Proprietà Gradle AndroidX e memoria JVM',
    language: 'gradle',
    content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true`,
  },
  {
    path: 'gradle/wrapper/gradle-wrapper.properties',
    phase: 1,
    title: 'Versione Gradle fissata (8.14.5 compatibile AGP 8.7.3)',
    language: 'gradle',
    content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.14.5-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists`,
  },
  {
    path: 'app/build.gradle.kts',
    phase: 1,
    title: 'Dipendenze modulo app (API 26+)',
    language: 'gradle',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

android {
    namespace = "it.polizia.rilievocds"
    compileSdk = 35

    defaultConfig {
        applicationId = "it.polizia.rilievocds"
        minSdk = 26 // Android 8.0 Oreo
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.12.01")
    implementation(composeBom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.fragment:fragment-ktx:1.8.5")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")

    // Room database locale
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")

    // CameraX
    implementation("androidx.camera:camera-core:1.4.1")
    implementation("androidx.camera:camera-camera2:1.4.1")
    implementation("androidx.camera:camera-lifecycle:1.4.1")
    implementation("androidx.camera:camera-view:1.4.1")
    implementation("androidx.exifinterface:exifinterface:1.3.7")

    // Fused Location Provider (GPS)
    implementation("com.google.android.gms:play-services-location:21.3.0")

    // Biometria e storage sicuro PIN
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("androidx.security:security-crypto:1.1.0-alpha06")

    // Immagini Compose (miniature e schermo intero)
    implementation("io.coil-kt:coil-compose:2.7.0")
}`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    phase: 1,
    title: 'Permessi Android e FileProvider',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.USE_BIOMETRIC" />

    <queries>
        <package android:name="com.whatsapp" />
        <package android:name="com.whatsapp.w4b" />
    </queries>

    <application
        android:name=".RilievoCdsApp"
        android:allowBackup="false"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="Rilievo CdS"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.Light.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>
    </application>
</manifest>`,
  },
  {
    path: 'app/src/main/res/xml/file_paths.xml',
    phase: 1,
    title: 'Percorsi privati FileProvider',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <files-path name="pdf_reports" path="reports/" />
    <files-path name="foto_originali" path="foto_originali/" />
    <files-path name="foto_pdf" path="foto_pdf/" />
</paths>`,
  },
  {
    path: 'app/src/main/res/values/ic_launcher_background.xml',
    phase: 1,
    title: 'Colore sfondo icona adattiva APK',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#3079B0</color>
</resources>`,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    phase: 1,
    title: 'Icona adattiva Android (launcher)',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>`,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
    phase: 1,
    title: 'Icona adattiva Android (rotonda)',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/RilievoCdsApp.kt',
    phase: 1,
    title: 'Classe Application (inizializzazione DB e storage)',
    language: 'kotlin',
    content: `package it.polizia.rilievocds

import android.app.Application
import it.polizia.rilievocds.data.local.AppDatabase
import it.polizia.rilievocds.data.local.entity.ImpostazioniStore
import it.polizia.rilievocds.data.repository.AccertamentoRepository
import it.polizia.rilievocds.util.GpsLocationHelper
import it.polizia.rilievocds.util.PdfReportGenerator
import it.polizia.rilievocds.util.PhotoStorageManager

class RilievoCdsApp : Application() {
    val database by lazy { AppDatabase.getInstance(this) }
    val repository by lazy { AccertamentoRepository(database.accertamentoDao()) }
    val impostazioni by lazy { ImpostazioniStore(this) }
    val photoManager by lazy { PhotoStorageManager(this) }
    val gpsHelper by lazy { GpsLocationHelper(this) }
    val pdfGenerator by lazy { PdfReportGenerator(this) }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/data/local/Converters.kt',
    phase: 1,
    title: 'TypeConverters Room per enum',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.data.local

import androidx.room.TypeConverter
import it.polizia.rilievocds.data.local.entity.LatoStrada
import it.polizia.rilievocds.data.local.entity.OrigineFoto
import it.polizia.rilievocds.data.local.entity.StatoAccertamento
import it.polizia.rilievocds.data.local.entity.TipoStrada

class Converters {
    @TypeConverter fun fromStato(v: StatoAccertamento): String = v.name
    @TypeConverter fun toStato(v: String): StatoAccertamento = StatoAccertamento.valueOf(v)

    @TypeConverter fun fromTipoStrada(v: TipoStrada): String = v.name
    @TypeConverter fun toTipoStrada(v: String): TipoStrada = TipoStrada.valueOf(v)

    @TypeConverter fun fromLatoStrada(v: LatoStrada): String = v.name
    @TypeConverter fun toLatoStrada(v: String): LatoStrada = LatoStrada.valueOf(v)

    @TypeConverter fun fromOrigineFoto(v: OrigineFoto): String = v.name
    @TypeConverter fun toOrigineFoto(v: String): OrigineFoto = OrigineFoto.valueOf(v)
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/data/local/entity/AccertamentoEntity.kt',
    phase: 1,
    title: 'Entità Room Accertamento',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class StatoAccertamento { BOZZA, COMPLETATO }
enum class TipoStrada { URBANA, EXTRAURBANA }
enum class LatoStrada { DESTRO, SINISTRO, CENTRO_CARREGGIATA }

@Entity(tableName = "accertamenti")
data class AccertamentoEntity(
    @PrimaryKey val id: String,
    val anno: Int,
    val numeroProgressivo: Int,
    val codiceProgressivo: String,
    val dataOraMillis: Long,
    val tipoStrada: TipoStrada,
    val luogo: String,
    val kmOCivico: String,
    val latoStrada: LatoStrada,
    val direzioneMarcia: String,
    val articolo: String,
    val comma: String,
    val descrizione: String,
    val targa: String,
    val operatore: String,
    val stato: StatoAccertamento,
    val latitudine: Double?,
    val longitudine: Double?,
    val precisioneMetri: Float?,
    val gpsRilevatoMillis: Long?,
    val indirizzoProposto: String?,
    val firmaPath: String?,
    val creatoMillis: Long,
    val aggiornatoMillis: Long
)`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/data/local/entity/FotoAccertamentoEntity.kt',
    phase: 1,
    title: 'Entità Room Foto (originali + PDF)',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.data.local.entity

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

enum class OrigineFoto { CAMERA, GALLERIA }

@Entity(
    tableName = "foto_accertamento",
    foreignKeys = [
        ForeignKey(
            entity = AccertamentoEntity::class,
            parentColumns = ["id"],
            childColumns = ["accertamentoId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("accertamentoId")]
)
data class FotoAccertamentoEntity(
    @PrimaryKey val id: String,
    val accertamentoId: String,
    val ordine: Int,
    val origine: OrigineFoto,
    val originalPath: String,
    val pdfCompressedPath: String,
    val scattataMillis: Long,
    val latitudine: Double?,
    val longitudine: Double?,
    val precisioneMetri: Float?
)`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/data/local/entity/ImpostazioniStore.kt',
    phase: 1,
    title: 'Archivio cifrato impostazioni e PIN',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.data.local.entity

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import java.security.MessageDigest

class ImpostazioniStore(context: Context) {
    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val prefs = EncryptedSharedPreferences.create(
        context,
        "rilievo_cds_settings_enc",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    var ente: String
        get() = prefs.getString("ente", "Comune di") ?: "Comune di"
        set(v) = prefs.edit().putString("ente", v).apply()

    var comando: String
        get() = prefs.getString("comando", "Corpo di Polizia Locale") ?: "Corpo di Polizia Locale"
        set(v) = prefs.edit().putString("comando", v).apply()

    var operatoreDefault: String
        get() = prefs.getString("operatore", "") ?: ""
        set(v) = prefs.edit().putString("operatore", v).apply()

    fun hasPin(): Boolean = !prefs.getString("pin_hash", null).isNullOrBlank()

    fun setPin(pin: String) {
        prefs.edit().putString("pin_hash", sha256(pin)).apply()
    }

    fun verifyPin(pin: String): Boolean {
        val saved = prefs.getString("pin_hash", null) ?: return false
        return saved == sha256(pin)
    }

    private fun sha256(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
        return digest.digest("rilievo_cds:\$input".toByteArray())
            .joinToString("") { "%02x".format(it) }
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/data/local/dao/AccertamentoDao.kt',
    phase: 1,
    title: 'DAO Room con ricerca e progressivo',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.data.local.dao

import androidx.room.*
import it.polizia.rilievocds.data.local.entity.AccertamentoEntity
import it.polizia.rilievocds.data.local.entity.FotoAccertamentoEntity
import it.polizia.rilievocds.data.local.entity.StatoAccertamento
import kotlinx.coroutines.flow.Flow

data class AccertamentoConFoto(
    @Embedded val accertamento: AccertamentoEntity,
    @Relation(parentColumn = "id", entityColumn = "accertamentoId")
    val foto: List<FotoAccertamentoEntity>
)

@Dao
interface AccertamentoDao {

    @Transaction
    @Query("""
        SELECT * FROM accertamenti
        WHERE (:stato IS NULL OR stato = :stato)
          AND (:articolo = '' OR articolo LIKE '%' || :articolo || '%')
          AND (:dataDa IS NULL OR dataOraMillis >= :dataDa)
          AND (:dataA IS NULL OR dataOraMillis <= :dataA)
          AND (:query = '' OR luogo LIKE '%' || :query || '%'
               OR codiceProgressivo LIKE '%' || :query || '%'
               OR articolo LIKE '%' || :query || '%'
               OR targa LIKE '%' || :query || '%')
        ORDER BY dataOraMillis DESC, numeroProgressivo DESC
    """)
    fun osservaFiltrati(
        query: String,
        articolo: String,
        stato: StatoAccertamento?,
        dataDa: Long?,
        dataA: Long?
    ): Flow<List<AccertamentoConFoto>>

    @Transaction
    @Query("SELECT * FROM accertamenti WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): AccertamentoConFoto?

    @Query("SELECT COALESCE(MAX(numeroProgressivo), 0) FROM accertamenti WHERE anno = :anno")
    suspend fun getMaxProgressivo(anno: Int): Int

    @Upsert
    suspend fun upsertAccertamento(entity: AccertamentoEntity)

    @Delete
    suspend fun deleteAccertamento(entity: AccertamentoEntity)

    @Upsert
    suspend fun upsertFoto(foto: FotoAccertamentoEntity)

    @Delete
    suspend fun deleteFoto(foto: FotoAccertamentoEntity)
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/data/local/AppDatabase.kt',
    phase: 1,
    title: 'Database Room singleton',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import it.polizia.rilievocds.data.local.dao.AccertamentoDao
import it.polizia.rilievocds.data.local.entity.AccertamentoEntity
import it.polizia.rilievocds.data.local.entity.FotoAccertamentoEntity

@Database(
    entities = [AccertamentoEntity::class, FotoAccertamentoEntity::class],
    version = 1,
    exportSchema = false
)
@TypeConverters(Converters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun accertamentoDao(): AccertamentoDao

    companion object {
        @Volatile private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase =
            INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "rilievo_cds.db"
                ).build().also { INSTANCE = it }
            }
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/data/repository/AccertamentoRepository.kt',
    phase: 1,
    title: 'Repository MVVM',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.data.repository

import it.polizia.rilievocds.data.local.dao.AccertamentoConFoto
import it.polizia.rilievocds.data.local.dao.AccertamentoDao
import it.polizia.rilievocds.data.local.entity.AccertamentoEntity
import it.polizia.rilievocds.data.local.entity.FotoAccertamentoEntity
import it.polizia.rilievocds.data.local.entity.StatoAccertamento
import kotlinx.coroutines.flow.Flow
import java.io.File
import java.util.Calendar

class AccertamentoRepository(private val dao: AccertamentoDao) {

    fun osservaFiltrati(
        query: String = "",
        articolo: String = "",
        stato: StatoAccertamento? = null,
        dataDa: Long? = null,
        dataA: Long? = null
    ): Flow<List<AccertamentoConFoto>> =
        dao.osservaFiltrati(query.trim(), articolo.trim(), stato, dataDa, dataA)

    suspend fun prossimoProgressivo(): Pair<Int, String> {
        val anno = Calendar.getInstance().get(Calendar.YEAR)
        val next = dao.getMaxProgressivo(anno) + 1
        return next to "$anno/\${next.toString().padStart(4, '0')}"
    }

    suspend fun salvaAccertamento(entity: AccertamentoEntity) =
        dao.upsertAccertamento(entity)

    suspend fun eliminaAccertamento(item: AccertamentoConFoto) {
        item.foto.forEach { f ->
            File(f.originalPath).delete()
            File(f.pdfCompressedPath).delete()
        }
        dao.deleteAccertamento(item.accertamento)
    }

    suspend fun salvaFoto(foto: FotoAccertamentoEntity) =
        dao.upsertFoto(foto)

    suspend fun eliminaFoto(foto: FotoAccertamentoEntity) {
        File(foto.originalPath).delete()
        File(foto.pdfCompressedPath).delete()
        dao.deleteFoto(foto)
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/ui/theme/HighContrastTheme.kt',
    phase: 1,
    title: 'Tema Material 3 leggibile sotto il sole',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val BluIstituzionale = Color(0xFF0A3D82)
val NeroInchiostro = Color(0xFF0B1320)
val GrigioSfondo = Color(0xFFF4F6F9)
val VerdeOk = Color(0xFF0F6D3F)
val AmbraAttenzione = Color(0xFF8A4B00)
val RossoErrore = Color(0xFFA61B1B)

private val SunReadableScheme = lightColorScheme(
    primary = BluIstituzionale,
    onPrimary = Color.White,
    background = GrigioSfondo,
    onBackground = NeroInchiostro,
    surface = Color.White,
    onSurface = NeroInchiostro,
    error = RossoErrore,
    onError = Color.White,
    outline = Color(0xFF94A3B8)
)

@Composable
fun RilievoCdsTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = SunReadableScheme,
        content = content
    )
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/util/PhotoStorageManager.kt',
    phase: 2,
    title: 'Gestione foto private + compressione PDF',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.util

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import java.io.File
import java.io.FileOutputStream
import java.util.UUID

class PhotoStorageManager(private val context: Context) {
    private val dirOriginali = File(context.filesDir, "foto_originali").apply { mkdirs() }
    private val dirPdf = File(context.filesDir, "foto_pdf").apply { mkdirs() }

    fun createTargetOriginalFile(): File =
        File(dirOriginali, "IMG_\${UUID.randomUUID()}.jpg")

    fun copyFromGallery(uri: Uri): File {
        val dest = createTargetOriginalFile()
        context.contentResolver.openInputStream(uri)?.use { input ->
            FileOutputStream(dest).use { output -> input.copyTo(output) }
        }
        return dest
    }

    fun createCompressedCopyForPdf(
        originalFile: File,
        maxDimension: Int = 1280,
        quality: Int = 74
    ): File {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(originalFile.absolutePath, bounds)

        var sampleSize = 1
        while (bounds.outWidth / sampleSize > maxDimension * 2 ||
            bounds.outHeight / sampleSize > maxDimension * 2) {
            sampleSize *= 2
        }

        val decoded = BitmapFactory.decodeFile(
            originalFile.absolutePath,
            BitmapFactory.Options().apply { inSampleSize = sampleSize }
        ) ?: error("Impossibile decodificare foto")

        val rotated = rotateIfNeeded(originalFile, decoded)
        val scale = minOf(1f, maxDimension.toFloat() / maxOf(rotated.width, rotated.height))
        val outBitmap = Bitmap.createScaledBitmap(
            rotated,
            (rotated.width * scale).toInt().coerceAtLeast(1),
            (rotated.height * scale).toInt().coerceAtLeast(1),
            true
        )

        val dest = File(dirPdf, "PDF_\${originalFile.nameWithoutExtension}.jpg")
        FileOutputStream(dest).use { out ->
            outBitmap.compress(Bitmap.CompressFormat.JPEG, quality, out)
        }
        if (outBitmap != rotated) outBitmap.recycle()
        if (rotated != decoded) rotated.recycle()
        decoded.recycle()
        return dest
    }

    private fun rotateIfNeeded(file: File, bitmap: Bitmap): Bitmap {
        val exif = ExifInterface(file.absolutePath)
        val deg = when (exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90f
            ExifInterface.ORIENTATION_ROTATE_180 -> 180f
            ExifInterface.ORIENTATION_ROTATE_270 -> 270f
            else -> 0f
        }
        if (deg == 0f) return bitmap
        val matrix = Matrix().apply { postRotate(deg) }
        return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
    }

    /**
     * Esporta opzionalmente una copia visibile nella Galleria pubblica (Immagini/RilievoCdS).
     * Le foto restano comunque salvate nella memoria privata filesDir.
     */
    fun saveToGallery(originalFile: File, displayName: String): Uri? {
        val resolver = context.contentResolver
        val values = android.content.ContentValues().apply {
            put(android.provider.MediaStore.Images.Media.DISPLAY_NAME, displayName)
            put(android.provider.MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
                put(
                    android.provider.MediaStore.Images.Media.RELATIVE_PATH,
                    android.os.Environment.DIRECTORY_PICTURES + "/RilievoCdS"
                )
            }
        }
        val uri = resolver.insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
            ?: return null
        resolver.openOutputStream(uri)?.use { out ->
            originalFile.inputStream().use { input -> input.copyTo(out) }
        }
        return uri
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/ui/screens/CameraCaptureScreen.kt',
    phase: 2,
    title: 'Schermata scatto CameraX',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.ui.screens

import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.io.File

@Composable
fun CameraCaptureScreen(
    fotoCount: Int,
    minFoto: Int = 4,
    createOutputFile: () -> File,
    onCaptured: (File) -> Unit,
    onError: (String) -> Unit,
    onClose: () -> Unit
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val scope = rememberCoroutineScope()
    val imageCapture = remember {
        ImageCapture.Builder()
            .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
            .build()
    }
    var flashing by remember { mutableStateOf(false) }
    var bannerText by remember { mutableStateOf<String?>(null) }
    val remaining = (minFoto - fotoCount).coerceAtLeast(0)

    Box(modifier = Modifier.fillMaxSize().background(Color.Black)) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                val previewView = PreviewView(ctx)
                val future = ProcessCameraProvider.getInstance(ctx)
                future.addListener({
                    val provider = future.get()
                    val preview = Preview.Builder().build().also {
                        it.setSurfaceProvider(previewView.surfaceProvider)
                    }
                    provider.unbindAll()
                    provider.bindToLifecycle(
                        lifecycleOwner,
                        CameraSelector.DEFAULT_BACK_CAMERA,
                        preview,
                        imageCapture
                    )
                }, ContextCompat.getMainExecutor(ctx))
                previewView
            }
        )

        // Barra superiore contatore foto minime
        Column(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .fillMaxWidth()
                .background(Color(0xD90B1320))
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = if (remaining == 0)
                    "$fotoCount / $minFoto · Minimo raggiunto"
                else
                    "$fotoCount / $minFoto · Mancano $remaining foto",
                color = if (remaining == 0) Color(0xFF86EFAC) else Color(0xFFFCD34D),
                fontWeight = FontWeight.Bold
            )
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                repeat(minFoto) { idx ->
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(8.dp)
                            .background(
                                if (idx < fotoCount) Color(0xFF22C55E) else Color(0x55FFFFFF),
                                RoundedCornerShape(4.dp)
                            )
                    )
                }
            }
        }

        // Flash visivo allo scatto
        if (flashing) {
            Box(modifier = Modifier.fillMaxSize().background(Color(0xCCFFFFFF)))
        }

        // Feedback immediato acquisizione
        bannerText?.let { msg ->
            Surface(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 86.dp, start = 16.dp, end = 16.dp),
                color = if (remaining == 0) Color(0xFF0F6D3F) else Color(0xEE0B1320),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text(
                    text = msg,
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)
                )
            }
        }

        Row(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(Color(0xE60B1320))
                .padding(20.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            OutlinedButton(onClick = onClose, modifier = Modifier.height(56.dp)) {
                Text("Fine ($fotoCount)", color = Color.White)
            }
            Button(
                modifier = Modifier.weight(1f).height(56.dp),
                onClick = {
                    val file = createOutputFile()
                    val options = ImageCapture.OutputFileOptions.Builder(file).build()
                    flashing = true
                    scope.launch {
                        delay(160)
                        flashing = false
                    }
                    imageCapture.takePicture(
                        options,
                        ContextCompat.getMainExecutor(context),
                        object : ImageCapture.OnImageSavedCallback {
                            override fun onImageSaved(out: ImageCapture.OutputFileResults) {
                                val next = fotoCount + 1
                                val left = (minFoto - next).coerceAtLeast(0)
                                bannerText = if (left == 0)
                                    "Foto $next acquisita · Minimo di $minFoto raggiunto"
                                else
                                    "Foto $next acquisita · Mancano $left foto al minimo"
                                onCaptured(file)
                                scope.launch {
                                    delay(3000)
                                    bannerText = null
                                }
                            }
                            override fun onError(exc: ImageCaptureException) =
                                onError("Errore scatto: \${exc.message}")
                        }
                    )
                }
            ) {
                Text("Scatta foto", fontWeight = FontWeight.Bold)
            }
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/util/GpsLocationHelper.kt',
    phase: 3,
    title: 'Fused Location Provider + Geocoder',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.util

import android.annotation.SuppressLint
import android.content.Context
import android.location.Geocoder
import android.location.Location
import android.location.LocationManager
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.android.gms.tasks.CancellationTokenSource
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import java.util.Locale
import kotlin.coroutines.resume

data class GpsReading(
    val latitudine: Double,
    val longitudine: Double,
    val precisioneMetri: Float,
    val timestampMillis: Long,
    val indirizzoProposto: String?
)

class GpsLocationHelper(private val context: Context) {
    private val client = LocationServices.getFusedLocationProviderClient(context)

    fun isGpsEnabled(): Boolean {
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        return lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
            lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
    }

    @SuppressLint("MissingPermission")
    suspend fun getCurrentLocation(): Result<GpsReading> {
        if (!isGpsEnabled()) {
            return Result.failure(IllegalStateException("GPS spento. Attiva la localizzazione."))
        }
        val cts = CancellationTokenSource()
        val loc = suspendCancellableCoroutine<Location?> { cont ->
            client.getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, cts.token)
                .addOnSuccessListener { cont.resume(it) }
                .addOnFailureListener { cont.resume(null) }
            cont.invokeOnCancellation { cts.cancel() }
        } ?: return Result.failure(IllegalStateException("Segnale GPS non disponibile."))

        val address = reverseGeocode(loc.latitude, loc.longitude)
        return Result.success(
            GpsReading(
                latitudine = loc.latitude,
                longitudine = loc.longitude,
                precisioneMetri = loc.accuracy,
                timestampMillis = loc.time,
                indirizzoProposto = address
            )
        )
    }

    @Suppress("DEPRECATION")
    private suspend fun reverseGeocode(lat: Double, lon: Double): String? =
        withContext(Dispatchers.IO) {
            try {
                if (!Geocoder.isPresent()) return@withContext null
                val geocoder = Geocoder(context, Locale.ITALY)
                val list = geocoder.getFromLocation(lat, lon, 1)
                list?.firstOrNull()?.getAddressLine(0)
            } catch (_: Exception) {
                null // Modalità offline: nessun crash
            }
        }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/util/PdfReportGenerator.kt',
    phase: 4,
    title: 'Report PDF A4 nativo con foto 2×2',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.util

import android.content.Context
import android.graphics.*
import android.graphics.pdf.PdfDocument
import it.polizia.rilievocds.data.local.entity.AccertamentoEntity
import it.polizia.rilievocds.data.local.entity.FotoAccertamentoEntity
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.*
import kotlin.math.ceil

class PdfReportGenerator(private val context: Context) {
    private val pageWidth = 595   // A4 @ 72 DPI
    private val pageHeight = 842
    private val margin = 36f
    private val sdf = SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.ITALY)

    fun generate(
        acc: AccertamentoEntity,
        foto: List<FotoAccertamentoEntity>,
        ente: String,
        comando: String,
        logo: Bitmap?
    ): File {
        val doc = PdfDocument()
        val totalPhotoPages = ceil(foto.size / 4.0).toInt()
        val totalPages = 1 + totalPhotoPages

        val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(11, 19, 32); textSize = 14f; isFakeBoldText = true
        }
        val bodyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(11, 19, 32); textSize = 10.5f
        }
        val mutedPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(51, 65, 85); textSize = 8.5f
        }
        val barPaint = Paint().apply { color = Color.rgb(10, 61, 130) }

        fun drawHeader(canvas: Canvas, pageNum: Int, subtitle: String) {
            canvas.drawRect(margin, margin, pageWidth - margin, margin + 6f, barPaint)
            var tx = margin
            if (logo != null) {
                canvas.drawBitmap(logo, null, RectF(margin, margin + 12f, margin + 44f, margin + 56f), null)
                tx += 52f
            }
            canvas.drawText(ente.uppercase(), tx, margin + 26f, titlePaint)
            canvas.drawText(comando, tx, margin + 40f, mutedPaint)
            canvas.drawText(subtitle, tx, margin + 54f, bodyPaint)
            canvas.drawText("N. \${acc.codiceProgressivo}", pageWidth - margin - 90f, margin + 26f, titlePaint)
            canvas.drawText("Pagina \$pageNum di \$totalPages", pageWidth - margin - 72f, pageHeight - 20f, mutedPaint)
        }

        val p1 = doc.startPage(PdfDocument.PageInfo.Builder(pageWidth, pageHeight, 1).create())
        var y = margin + 88f
        drawHeader(p1.canvas, 1, "RAPPORTO DI ACCERTAMENTO C.D.S.")
        val rows = listOf(
            "Data e ora" to sdf.format(Date(acc.dataOraMillis)),
            "Operatore" to acc.operatore,
            "Tipo strada" to acc.tipoStrada.name,
            "Luogo" to "\${acc.luogo} \${acc.kmOCivico}".trim(),
            "Lato / Direzione" to "\${acc.latoStrada.name} \${acc.direzioneMarcia}".trim(),
            "Articolo e comma" to "Art. \${acc.articolo} comma \${acc.comma}",
            "Descrizione" to acc.descrizione,
            "Targa" to acc.targa.ifBlank { "Non indicata" },
            "GPS" to (if (acc.latitudine != null && acc.longitudine != null)
                "\${acc.latitudine}, \${acc.longitudine} (±\${acc.precisioneMetri?.toInt()} m)"
                else "Non rilevato")
        )
        rows.forEach { (k, v) ->
            p1.canvas.drawText(k.uppercase(), margin, y, mutedPaint)
            p1.canvas.drawText(v, margin, y + 14f, bodyPaint)
            y += 34f
        }
        p1.canvas.drawText("Firma operatore: ____________________________________", margin, pageHeight - 66f, bodyPaint)
        doc.finishPage(p1)

        val gap = 16f
        val cellW = (pageWidth - margin * 2 - gap) / 2f
        val cellH = 300f
        for (p in 0 until totalPhotoPages) {
            val pageNum = p + 2
            val page = doc.startPage(PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNum).create())
            drawHeader(page.canvas, pageNum, "DOCUMENTAZIONE FOTOGRAFICA (\${p + 1}/\$totalPhotoPages)")
            val slice = foto.drop(p * 4).take(4)
            slice.forEachIndexed { idx, f ->
                val col = idx % 2
                val row = idx / 2
                val x = margin + col * (cellW + gap)
                val cy = margin + 84f + row * (cellH + gap)
                val bmp = BitmapFactory.decodeFile(f.pdfCompressedPath)
                if (bmp != null) {
                    page.canvas.drawBitmap(bmp, null, RectF(x, cy, x + cellW, cy + 230f), null)
                    bmp.recycle()
                }
                page.canvas.drawText("Foto \${p * 4 + idx + 1} · \${sdf.format(Date(f.scattataMillis))}", x, cy + 248f, mutedPaint)
                val gpsStr = if (f.latitudine != null && f.longitudine != null)
                    "GPS: \${f.latitudine}, \${f.longitudine}" else "GPS: n/d"
                page.canvas.drawText(gpsStr, x, cy + 262f, mutedPaint)
            }
            doc.finishPage(page)
        }

        val reportsDir = File(context.filesDir, "reports").apply { mkdirs() }
        val outFile = File(reportsDir, "Accertamento_\${acc.codiceProgressivo.replace('/', '_')}.pdf")
        FileOutputStream(outFile).use { doc.writeTo(it) }
        doc.close()
        return outFile
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/ui/viewmodel/AccertamentiViewModel.kt',
    phase: 4,
    title: 'ViewModel MVVM (Elenco, Filtri, Azioni)',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import it.polizia.rilievocds.data.local.dao.AccertamentoConFoto
import it.polizia.rilievocds.data.local.entity.*
import it.polizia.rilievocds.data.repository.AccertamentoRepository
import it.polizia.rilievocds.util.GpsLocationHelper
import it.polizia.rilievocds.util.PhotoStorageManager
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import java.io.File
import java.util.*

class AccertamentiViewModel(
    private val repo: AccertamentoRepository,
    private val photoManager: PhotoStorageManager,
    private val gpsHelper: GpsLocationHelper
) : ViewModel() {

    private val _query = MutableStateFlow("")
    private val _stato = MutableStateFlow<StatoAccertamento?>(null)

    val query: StateFlow<String> = _query
    val stato: StateFlow<StatoAccertamento?> = _stato

    @OptIn(kotlinx.coroutines.ExperimentalCoroutinesApi::class)
    val elenco: StateFlow<List<AccertamentoConFoto>> = combine(_query, _stato) { q, s -> q to s }
        .flatMapLatest { (q, s) -> repo.osservaFiltrati(query = q, stato = s) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    fun setQuery(value: String) { _query.value = value }
    fun setStato(value: StatoAccertamento?) { _stato.value = value }

    suspend fun creaNuovo(operatoreDefault: String): AccertamentoEntity {
        val (num, code) = repo.prossimoProgressivo()
        val now = System.currentTimeMillis()
        val year = Calendar.getInstance().get(Calendar.YEAR)
        return AccertamentoEntity(
            id = UUID.randomUUID().toString(),
            anno = year,
            numeroProgressivo = num,
            codiceProgressivo = code,
            dataOraMillis = now,
            tipoStrada = TipoStrada.URBANA,
            luogo = "",
            kmOCivico = "",
            latoStrada = LatoStrada.DESTRO,
            direzioneMarcia = "",
            articolo = "",
            comma = "",
            descrizione = "",
            targa = "",
            operatore = operatoreDefault,
            stato = StatoAccertamento.BOZZA,
            latitudine = null,
            longitudine = null,
            precisioneMetri = null,
            gpsRilevatoMillis = null,
            indirizzoProposto = null,
            firmaPath = null,
            creatoMillis = now,
            aggiornatoMillis = now
        )
    }

    fun salva(entity: AccertamentoEntity, onDone: () -> Unit = {}) = viewModelScope.launch {
        repo.salvaAccertamento(entity.copy(aggiornatoMillis = System.currentTimeMillis()))
        onDone()
    }

    fun elimina(item: AccertamentoConFoto) = viewModelScope.launch {
        repo.eliminaAccertamento(item)
    }

    fun aggiungiFotoDaCamera(
        accId: String,
        originalFile: File,
        ordine: Int,
        lat: Double?,
        lon: Double?,
        acc: Float?,
        onSaved: (FotoAccertamentoEntity) -> Unit = {}
    ) = viewModelScope.launch {
        val compressed = photoManager.createCompressedCopyForPdf(originalFile)
        val entity = FotoAccertamentoEntity(
            id = UUID.randomUUID().toString(),
            accertamentoId = accId,
            ordine = ordine,
            origine = OrigineFoto.CAMERA,
            originalPath = originalFile.absolutePath,
            pdfCompressedPath = compressed.absolutePath,
            scattataMillis = System.currentTimeMillis(),
            latitudine = lat,
            longitudine = lon,
            precisioneMetri = acc
        )
        repo.salvaFoto(entity)
        onSaved(entity)
    }

    fun rilevaGps(onResult: (Result<it.polizia.rilievocds.util.GpsReading>) -> Unit) =
        viewModelScope.launch { onResult(gpsHelper.getCurrentLocation()) }

    class Factory(
        private val repo: AccertamentoRepository,
        private val photoManager: PhotoStorageManager,
        private val gpsHelper: GpsLocationHelper
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T =
            AccertamentiViewModel(repo, photoManager, gpsHelper) as T
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/ui/screens/ElencoScreen.kt',
    phase: 4,
    title: 'Schermata 1 — Elenco accertamenti Compose',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import it.polizia.rilievocds.data.local.dao.AccertamentoConFoto
import it.polizia.rilievocds.data.local.entity.StatoAccertamento

@Composable
fun ElencoScreen(
    items: List<AccertamentoConFoto>,
    query: String,
    statoFiltro: StatoAccertamento?,
    onQueryChange: (String) -> Unit,
    onStatoChange: (StatoAccertamento?) -> Unit,
    onNewClick: () -> Unit,
    onEditClick: (AccertamentoConFoto) -> Unit,
    onPreviewClick: (AccertamentoConFoto) -> Unit
) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Accertamenti CdS", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)

        Button(
            onClick = onNewClick,
            modifier = Modifier.fillMaxWidth().height(56.dp)
        ) {
            Text("+ Nuovo accertamento", fontWeight = FontWeight.Bold)
        }

        OutlinedTextField(
            value = query,
            onValueChange = onQueryChange,
            label = { Text("Cerca luogo, articolo, targa...") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = statoFiltro == null, onClick = { onStatoChange(null) }, label = { Text("Tutti") })
            FilterChip(selected = statoFiltro == StatoAccertamento.BOZZA, onClick = { onStatoChange(StatoAccertamento.BOZZA) }, label = { Text("Bozze") })
            FilterChip(selected = statoFiltro == StatoAccertamento.COMPLETATO, onClick = { onStatoChange(StatoAccertamento.COMPLETATO) }, label = { Text("Completati") })
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.weight(1f)) {
            items(items, key = { it.accertamento.id }) { row ->
                val a = row.accertamento
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("\${a.codiceProgressivo} · \${a.stato.name}", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                        Text(a.luogo.ifBlank { "Luogo non inserito" }, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text("Art. \${a.articolo.ifBlank { "—" }} c.\${a.comma.ifBlank { "—" }} · \${row.foto.size} foto")
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = { onEditClick(row) }, modifier = Modifier.weight(1f).height(48.dp)) {
                                Text("Modifica")
                            }
                            Button(onClick = { onPreviewClick(row) }, modifier = Modifier.weight(1f).height(48.dp)) {
                                Text("Report PDF")
                            }
                        }
                    }
                }
            }
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/ui/screens/FormAccertamentoScreen.kt',
    phase: 4,
    title: 'Schermata 2 — Nuovo / Modifica Compose',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import it.polizia.rilievocds.data.local.entity.AccertamentoEntity
import it.polizia.rilievocds.data.local.entity.StatoAccertamento

@Composable
fun FormAccertamentoScreen(
    initial: AccertamentoEntity,
    fotoCount: Int,
    onOpenCamera: (AccertamentoEntity) -> Unit,
    onRequestGps: (AccertamentoEntity) -> Unit,
    onSave: (AccertamentoEntity) -> Unit,
    onPreview: (AccertamentoEntity) -> Unit,
    onBack: () -> Unit
) {
    var form by remember(initial) { mutableStateOf(initial) }

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Accertamento N. \${form.codiceProgressivo}", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)

        OutlinedButton(onClick = { onRequestGps(form) }, modifier = Modifier.fillMaxWidth().height(52.dp)) {
            Text(
                if (form.latitudine != null)
                    "Aggiorna GPS (\${"%.5f".format(form.latitudine)}, \${"%.5f".format(form.longitudine)} · ±\${form.precisioneMetri?.toInt()}m)"
                else "Rileva posizione GPS"
            )
        }

        OutlinedTextField(value = form.luogo, onValueChange = { form = form.copy(luogo = it) }, label = { Text("Luogo (strada o via)") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = form.kmOCivico, onValueChange = { form = form.copy(kmOCivico = it) }, label = { Text("Km o numero civico") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = form.articolo, onValueChange = { form = form.copy(articolo = it) }, label = { Text("Articolo violato") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = form.comma, onValueChange = { form = form.copy(comma = it) }, label = { Text("Comma") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = form.targa, onValueChange = { form = form.copy(targa = it.uppercase()) }, label = { Text("Targa veicolo (facoltativa)") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = form.descrizione, onValueChange = { form = form.copy(descrizione = it) }, label = { Text("Breve descrizione infrazione") }, minLines = 3, modifier = Modifier.fillMaxWidth())

        Button(onClick = { onOpenCamera(form) }, modifier = Modifier.fillMaxWidth().height(56.dp)) {
            Text("Scatta foto con CameraX ($fotoCount / min. 4)")
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = onBack, modifier = Modifier.height(52.dp)) { Text("Indietro") }
            OutlinedButton(onClick = { onSave(form.copy(stato = StatoAccertamento.BOZZA)) }, modifier = Modifier.weight(1f).height(52.dp)) {
                Text("Salva bozza")
            }
            Button(
                enabled = fotoCount >= 4 && form.luogo.isNotBlank() && form.articolo.isNotBlank(),
                onClick = { onPreview(form.copy(stato = StatoAccertamento.COMPLETATO)) },
                modifier = Modifier.weight(1f).height(52.dp)
            ) {
                Text("PDF e invio")
            }
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/ui/screens/AnteprimaReportScreen.kt',
    phase: 4,
    title: 'Schermata 3 — Anteprima PDF e Invio',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import it.polizia.rilievocds.data.local.entity.AccertamentoEntity
import java.io.File

@Composable
fun AnteprimaReportScreen(
    accertamento: AccertamentoEntity,
    pdfFile: File?,
    fotoCount: Int,
    onGeneratePdf: () -> Unit,
    onShareEmail: (Boolean) -> Unit,
    onShareWhatsApp: (Boolean, Boolean) -> Unit,
    onBack: () -> Unit
) {
    var includiFoto by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Report PDF \${accertamento.codiceProgressivo}", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text("Luogo: \${accertamento.luogo} · Art. \${accertamento.articolo} c.\${accertamento.comma} · $fotoCount foto")

        if (pdfFile != null) {
            Text("PDF pronto in memoria privata: \${pdfFile.name}", color = MaterialTheme.colorScheme.primary)
        }

        Button(onClick = onGeneratePdf, modifier = Modifier.fillMaxWidth().height(54.dp)) {
            Text("Genera PDF A4")
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Checkbox(checked = includiFoto, onCheckedChange = { includiFoto = it })
            Text("Allega anche le singole foto ($fotoCount)")
        }

        Button(enabled = pdfFile != null, onClick = { onShareEmail(includiFoto) }, modifier = Modifier.fillMaxWidth().height(52.dp)) {
            Text("Invia via Email")
        }
        Button(enabled = pdfFile != null, onClick = { onShareWhatsApp(includiFoto, false) }, modifier = Modifier.fillMaxWidth().height(52.dp)) {
            Text("Condividi su WhatsApp")
        }
        OutlinedButton(enabled = pdfFile != null, onClick = { onShareWhatsApp(includiFoto, true) }, modifier = Modifier.fillMaxWidth().height(52.dp)) {
            Text("Condividi su WhatsApp Business")
        }
        OutlinedButton(onClick = onBack, modifier = Modifier.fillMaxWidth().height(48.dp)) {
            Text("Torna all'elenco")
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/MainActivity.kt',
    phase: 5,
    title: 'MainActivity (Compose, permessi e navigazione)',
    language: 'kotlin',
    content: `package it.polizia.rilievocds

import android.Manifest
import android.os.Bundle
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import it.polizia.rilievocds.data.local.entity.AccertamentoEntity
import it.polizia.rilievocds.data.local.entity.FotoAccertamentoEntity
import it.polizia.rilievocds.ui.screens.*
import it.polizia.rilievocds.ui.theme.RilievoCdsTheme
import it.polizia.rilievocds.ui.viewmodel.AccertamentiViewModel
import it.polizia.rilievocds.util.ShareHelper
import kotlinx.coroutines.launch
import java.io.File

private enum class Route { ELENCO, FORM, CAMERA, PREVIEW }

class MainActivity : FragmentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val app = application as RilievoCdsApp
        val shareHelper = ShareHelper(this)

        setContent {
            RilievoCdsTheme {
                Surface {
                    val vm: AccertamentiViewModel = viewModel(
                        factory = AccertamentiViewModel.Factory(app.repository, app.photoManager, app.gpsHelper)
                    )
                    val scope = rememberCoroutineScope()
                    val elenco by vm.elenco.collectAsStateWithLifecycle()
                    val query by vm.query.collectAsStateWithLifecycle()
                    val statoFiltro by vm.stato.collectAsStateWithLifecycle()

                    var route by remember { mutableStateOf(Route.ELENCO) }
                    var activeAcc by remember { mutableStateOf<AccertamentoEntity?>(null) }
                    var activeFoto by remember { mutableStateOf<List<FotoAccertamentoEntity>>(emptyList()) }
                    var generatedPdf by remember { mutableStateOf<File?>(null) }

                    val permLauncher = rememberLauncherForActivityResult(
                        ActivityResultContracts.RequestMultiplePermissions()
                    ) { /* gestisci feedback */ }

                    LaunchedEffect(Unit) {
                        permLauncher.launch(
                            arrayOf(
                                Manifest.permission.CAMERA,
                                Manifest.permission.ACCESS_FINE_LOCATION,
                                Manifest.permission.ACCESS_COARSE_LOCATION
                            )
                        )
                    }

                    when (route) {
                        Route.ELENCO -> ElencoScreen(
                            items = elenco,
                            query = query,
                            statoFiltro = statoFiltro,
                            onQueryChange = vm::setQuery,
                            onStatoChange = vm::setStato,
                            onNewClick = {
                                scope.launch {
                                    activeAcc = vm.creaNuovo(app.impostazioni.operatoreDefault)
                                    activeFoto = emptyList()
                                    generatedPdf = null
                                    route = Route.FORM
                                }
                            },
                            onEditClick = { row ->
                                activeAcc = row.accertamento
                                activeFoto = row.foto
                                generatedPdf = null
                                route = Route.FORM
                            },
                            onPreviewClick = { row ->
                                activeAcc = row.accertamento
                                activeFoto = row.foto
                                generatedPdf = null
                                route = Route.PREVIEW
                            }
                        )

                        Route.FORM -> activeAcc?.let { current ->
                            FormAccertamentoScreen(
                                initial = current,
                                fotoCount = activeFoto.size,
                                onOpenCamera = { updated ->
                                    activeAcc = updated
                                    vm.salva(updated)
                                    route = Route.CAMERA
                                },
                                onRequestGps = { updated ->
                                    activeAcc = updated
                                    vm.rilevamentoGpsCompat(updated) { next, err ->
                                        if (next != null) activeAcc = next
                                        if (err != null) Toast.makeText(this, err, Toast.LENGTH_LONG).show()
                                    }
                                },
                                onSave = { updated ->
                                    activeAcc = updated
                                    vm.salva(updated) { route = Route.ELENCO }
                                },
                                onPreview = { updated ->
                                    activeAcc = updated
                                    vm.salva(updated) { route = Route.PREVIEW }
                                },
                                onBack = { route = Route.ELENCO }
                            )
                        }

                        Route.CAMERA -> activeAcc?.let { current ->
                            CameraCaptureScreen(
                                fotoCount = activeFoto.size,
                                minFoto = 4,
                                createOutputFile = { app.photoManager.createTargetOriginalFile() },
                                onCaptured = { file ->
                                    vm.aggiungiFotoDaCamera(
                                        accId = current.id,
                                        originalFile = file,
                                        ordine = activeFoto.size + 1,
                                        lat = current.latitudine,
                                        lon = current.longitudine,
                                        acc = current.precisioneMetri,
                                        onSaved = { saved ->
                                            activeFoto = activeFoto + saved
                                        }
                                    )
                                },
                                onError = { msg -> Toast.makeText(this, msg, Toast.LENGTH_LONG).show() },
                                onClose = { route = Route.FORM }
                            )
                        }

                        Route.PREVIEW -> activeAcc?.let { current ->
                            AnteprimaReportScreen(
                                accertamento = current,
                                pdfFile = generatedPdf,
                                fotoCount = activeFoto.size,
                                onGeneratePdf = {
                                    generatedPdf = app.pdfGenerator.generate(
                                        acc = current,
                                        foto = activeFoto,
                                        ente = app.impostazioni.ente,
                                        comando = app.impostazioni.comando,
                                        logo = null
                                    )
                                },
                                onShareEmail = { extra ->
                                    generatedPdf?.let { pdf ->
                                        val photos = if (extra) activeFoto.map { File(it.originalPath) } else emptyList()
                                        shareHelper.shareEmail(
                                            pdfFile = pdf,
                                            extraPhotos = photos,
                                            subject = "Accertamento \${current.codiceProgressivo}",
                                            body = "Luogo: \${current.luogo}\\nArt. \${current.articolo} c.\${current.comma}"
                                        )
                                    }
                                },
                                onShareWhatsApp = { extra, business ->
                                    generatedPdf?.let { pdf ->
                                        val photos = if (extra) activeFoto.map { File(it.originalPath) } else emptyList()
                                        shareHelper.shareToWhatsApp(
                                            pdfFile = pdf,
                                            extraPhotos = photos,
                                            summaryText = "Accertamento \${current.codiceProgressivo} — \${current.luogo} — Art. \${current.articolo} c.\${current.comma}",
                                            business = business
                                        )
                                    }
                                },
                                onBack = { route = Route.ELENCO }
                            )
                        }
                    }
                }
            }
        }
    }
}

private fun AccertamentiViewModel.rilevamentoGpsCompat(
    current: AccertamentoEntity,
    callback: (AccertamentoEntity?, String?) -> Unit
) {
    rilevaGps { res ->
        res.onSuccess { r ->
            callback(
                current.copy(
                    latitudine = r.latitudine,
                    longitudine = r.longitudine,
                    precisioneMetri = r.precisioneMetri,
                    gpsRilevatoMillis = r.timestampMillis,
                    indirizzoProposto = r.indirizzoProposto,
                    luogo = current.luogo.ifBlank { r.indirizzoProposto ?: "" }
                ),
                null
            )
        }.onFailure { err ->
            callback(null, err.message ?: "Errore GPS")
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/util/ShareHelper.kt',
    phase: 5,
    title: 'Invio Email e WhatsApp via FileProvider',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.util

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import java.io.File

class ShareHelper(private val context: Context) {

    private fun uriFor(file: File) = FileProvider.getUriForFile(
        context,
        "\${context.packageName}.fileprovider",
        file
    )

    fun copySummaryToClipboard(text: String) {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText("Riepilogo CdS", text))
    }

    fun shareEmail(pdfFile: File, extraPhotos: List<File>, subject: String, body: String) {
        val uris = ArrayList(listOf(uriFor(pdfFile)) + extraPhotos.map(::uriFor))
        val intent = Intent(Intent.ACTION_SEND_MULTIPLE).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_SUBJECT, subject)
            putExtra(Intent.EXTRA_TEXT, body)
            putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, "Invia report PDF via Email"))
    }

    fun shareToWhatsApp(
        pdfFile: File,
        extraPhotos: List<File>,
        summaryText: String,
        business: Boolean
    ) {
        val pkg = if (business) "com.whatsapp.w4b" else "com.whatsapp"
        val uris = ArrayList(listOf(uriFor(pdfFile)) + extraPhotos.map(::uriFor))
        copySummaryToClipboard(summaryText)

        val intent = Intent(Intent.ACTION_SEND_MULTIPLE).apply {
            type = "*/*"
            \`package\` = pkg
            putExtra(Intent.EXTRA_TEXT, summaryText)
            putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        try {
            context.startActivity(intent)
        } catch (_: Exception) {
            intent.\`package\` = null
            context.startActivity(Intent.createChooser(intent, "Condividi report PDF"))
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/it/polizia/rilievocds/util/BiometricAuthHelper.kt',
    phase: 5,
    title: 'Autenticazione BiometricPrompt + PIN',
    language: 'kotlin',
    content: `package it.polizia.rilievocds.util

import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity

class BiometricAuthHelper(private val activity: FragmentActivity) {
    fun canAuthenticate(): Boolean {
        val mgr = BiometricManager.from(activity)
        val res = mgr.canAuthenticate(
            BiometricManager.Authenticators.BIOMETRIC_STRONG or
                BiometricManager.Authenticators.DEVICE_CREDENTIAL
        )
        return res == BiometricManager.BIOMETRIC_SUCCESS
    }

    fun prompt(onSuccess: () -> Unit, onFallbackPin: () -> Unit) {
        val executor = ContextCompat.getMainExecutor(activity)
        val bp = BiometricPrompt(activity, executor, object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                onSuccess()
            }
            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                onFallbackPin()
            }
        })
        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Accesso Rilievo CdS")
            .setSubtitle("Sblocca l'archivio accertamenti")
            .setNegativeButtonText("Usa PIN")
            .build()
        bp.authenticate(info)
    }
}`,
  },
  {
    path: 'installa_su_dispositivo.bat',
    phase: 5,
    title: 'Script Windows: compila e installa via USB (ADB)',
    language: 'shell',
    content: `@echo off
setlocal
echo === Rilievo CdS - Installazione su Android via USB (Windows) ===
echo.

set "ADB_CMD="

where adb >nul 2>nul
if not errorlevel 1 (
  set "ADB_CMD=adb"
)

if not defined ADB_CMD if exist "%LOCALAPPDATA%\\Android\\Sdk\\platform-tools\\adb.exe" (
  set "ADB_CMD=%LOCALAPPDATA%\\Android\\Sdk\\platform-tools\\adb.exe"
)
if not defined ADB_CMD if defined ANDROID_HOME if exist "%ANDROID_HOME%\\platform-tools\\adb.exe" (
  set "ADB_CMD=%ANDROID_HOME%\\platform-tools\\adb.exe"
)
if not defined ADB_CMD if defined ANDROID_SDK_ROOT if exist "%ANDROID_SDK_ROOT%\\platform-tools\\adb.exe" (
  set "ADB_CMD=%ANDROID_SDK_ROOT%\\platform-tools\\adb.exe"
)
if not defined ADB_CMD if exist "C:\\Android\\Sdk\\platform-tools\\adb.exe" (
  set "ADB_CMD=C:\\Android\\Sdk\\platform-tools\\adb.exe"
)
if not defined ADB_CMD if exist "C:\\platform-tools\\adb.exe" (
  set "ADB_CMD=C:\\platform-tools\\adb.exe"
)

if not defined ADB_CMD (
  echo [ERRORE] Comando "adb" non trovato nel PATH ne' nelle cartelle standard Android SDK.
  echo.
  echo Scegli una di queste 2 soluzioni:
  echo   A^) Metodo piu' semplice: apri la cartella RilievoCdS in Android Studio e premi Run ^(▶^).
  echo   B^) Installa "Android SDK Platform-Tools" oppure aggiungi al PATH di Windows:
  echo      %LOCALAPPDATA%\\Android\\Sdk\\platform-tools
  echo.
  pause
  exit /b 1
)

echo Usando ADB: "%ADB_CMD%"
echo.
echo 1. Verifica dispositivo Android collegato...
"%ADB_CMD%" devices
echo.
echo Assicurati di vedere il tuo telefono come "device" (non "unauthorized").
pause

if exist "gradlew.bat" (
  echo 2. Compilazione APK di debug...
  call gradlew.bat assembleDebug
  if errorlevel 1 (
    echo [ERRORE] Compilazione fallita. Apri il progetto in Android Studio per vedere il dettaglio.
    pause
    exit /b 1
  )
) else (
  echo [NOTA] gradlew.bat non ancora presente: apri prima la cartella in Android Studio
  echo        e fai Build -^> Build APK(s), oppure premi Invio se hai gia' app-debug.apk.
  pause
)

set "APK=app\\build\\outputs\\apk\\debug\\app-debug.apk"
if not exist "%APK%" (
  echo [ERRORE] File non trovato: %APK%
  pause
  exit /b 1
)

echo 3. Installazione APK sul dispositivo...
"%ADB_CMD%" install -r "%APK%"
if errorlevel 1 (
  echo [ERRORE] Installazione fallita. Controlla il cavo USB e il consenso sul telefono.
  pause
  exit /b 1
)

echo 4. Avvio app Rilievo CdS...
"%ADB_CMD%" shell am start -n it.polizia.rilievocds/.MainActivity
echo.
echo === Completato! ===
pause`,
  },
  {
    path: 'installa_su_dispositivo.sh',
    phase: 5,
    title: 'Script macOS/Linux: compila e installa via USB (ADB)',
    language: 'shell',
    content: `#!/usr/bin/env bash
set -euo pipefail

echo "=== Rilievo CdS - Installazione su Android via USB (macOS / Linux) ==="

ADB_CMD=""
if command -v adb >/dev/null 2>&1; then
  ADB_CMD="adb"
elif [ -n "\${ANDROID_HOME:-}" ] && [ -x "\${ANDROID_HOME}/platform-tools/adb" ]; then
  ADB_CMD="\${ANDROID_HOME}/platform-tools/adb"
elif [ -n "\${ANDROID_SDK_ROOT:-}" ] && [ -x "\${ANDROID_SDK_ROOT}/platform-tools/adb" ]; then
  ADB_CMD="\${ANDROID_SDK_ROOT}/platform-tools/adb"
elif [ -x "$HOME/Library/Android/sdk/platform-tools/adb" ]; then
  ADB_CMD="$HOME/Library/Android/sdk/platform-tools/adb"
elif [ -x "$HOME/Android/Sdk/platform-tools/adb" ]; then
  ADB_CMD="$HOME/Android/Sdk/platform-tools/adb"
fi

if [ -z "$ADB_CMD" ]; then
  echo "[ERRORE] Comando 'adb' non trovato nel PATH né nelle cartelle standard Android SDK."
  echo "Apri il progetto in Android Studio (Run) oppure installa platform-tools (macOS: brew install android-platform-tools)."
  exit 1
fi

echo "Usando ADB: $ADB_CMD"
echo "1. Verifica dispositivo collegato..."
"$ADB_CMD" devices
read -r -p "Verifica che il telefono compaia come 'device' e premi INVIO per continuare..."

if [ -f "./gradlew" ]; then
  echo "2. Compilazione APK di debug..."
  ./gradlew assembleDebug
else
  echo "[NOTA] Wrapper gradlew non ancora generato."
  echo "Apri prima la cartella in Android Studio (Build > Build APK(s)) oppure attendi Gradle Sync."
fi

APK="app/build/outputs/apk/debug/app-debug.apk"
if [ ! -f "$APK" ]; then
  echo "[ERRORE] File non trovato: $APK"
  exit 1
fi

echo "3. Installazione APK sul dispositivo..."
"$ADB_CMD" install -r "$APK"

echo "4. Avvio app Rilievo CdS..."
"$ADB_CMD" shell am start -n it.polizia.rilievocds/.MainActivity
echo "=== Installazione completata! ==="`,
  },
  {
    path: '.github/workflows/build-apk.yml',
    phase: 5,
    title: 'GitHub Actions: compila APK nel cloud senza Android Studio',
    language: 'shell',
    content: `name: Build Android Debug APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Rimuovi local.properties di Windows
        run: rm -f local.properties

      - name: Setup JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Installa Android SDK 35
        run: |
          SDKM="$(which sdkmanager || find "$ANDROID_HOME/cmdline-tools" -name sdkmanager | head -n 1)"
          yes | "$SDKM" --licenses > /dev/null 2>&1 || true
          "$SDKM" "platforms;android-35" "build-tools;35.0.0"

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.14.5'

      - name: Compila APK di Debug
        run: gradle assembleDebug --no-daemon --stacktrace

      - name: Carica APK scaricabile
        uses: actions/upload-artifact@v4
        with:
          name: RilievoCdS-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
          retention-days: 30`,
  },
  {
    path: 'README_APK.md',
    phase: 5,
    title: 'Guida completa: PWA, Cloud GitHub APK e USB/ADB',
    language: 'markdown',
    content: `# Rilievo CdS — Installazione su dispositivo Android

## Opzione 1 — Più veloce: Installa come PWA (ZERO Android Studio, ZERO PC)
1. Apri l'indirizzo web dell'app in **Google Chrome** sul telefono Android.
2. Tocca il menu **⋮** in alto a destra → **Installa app** (o **Aggiungi a schermata Home**).
3. L'icona **Rilievo CdS** compare sul telefono, funziona a schermo intero e anche offline.

## Opzione 2 — APK nativo compilato nel cloud con GitHub Actions (ZERO Android Studio)
1. Estrai questo ZIP e carica tutti i file in un repository **GitHub** (anche privato).
2. Vai nella scheda **Actions** del repository e avvia il workflow **Build Android Debug APK** (o fai push su \`main\`).
3. Dopo ~3 minuti, scarica l'artefatto **RilievoCdS-debug-apk**, estrai \`app-debug.apk\` e installalo direttamente sul telefono Android.

## Opzione 3 — Locale con PC e Android Studio (USB / ADB)
### Preparazione telefono (una sola volta)
1. **Impostazioni > Informazioni sul telefono** → tocca 7 volte **Numero build**.
2. **Opzioni sviluppatore** → attiva **Debug USB** → collega con cavo dati USB e accetta il popup.

### Avvio da PC
1. Apri la cartella \`RilievoCdS\` in **Android Studio** (Ladybug 2024.2+), attendi **Gradle Sync** e premi il pulsante verde **Run (▶)**.
2. In alternativa usa \`installa_su_dispositivo.bat\` (Windows) o \`installa_su_dispositivo.sh\` (macOS/Linux): gli script cercano automaticamente \`adb\` anche in \`%LOCALAPPDATA%\\Android\\Sdk\\platform-tools\`.`,
  },
];
