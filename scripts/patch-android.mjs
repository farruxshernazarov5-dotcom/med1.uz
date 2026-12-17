// Adds the permissions and the Google sign-in return link to the Android app.
// Run after `npx cap sync android` (npm run android:update does all steps).
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// Also runs by itself after every `npx cap sync` (package.json "capacitor:sync:after"); other platforms need nothing.
if (process.env.CAPACITOR_PLATFORM_NAME && process.env.CAPACITOR_PLATFORM_NAME !== "android") process.exit(0);

const file = "android/app/src/main/AndroidManifest.xml";
if (!existsSync(file)) {
  console.error(`✗ ${file} topilmadi. Avval: npx cap add android`);
  process.exit(1);
}
let xml = readFileSync(file, "utf8");

const permissions = [
  "android.permission.POST_NOTIFICATIONS",
  "android.permission.SCHEDULE_EXACT_ALARM",
  "android.permission.USE_EXACT_ALARM",
  "android.permission.RECEIVE_BOOT_COMPLETED",
  "android.permission.WAKE_LOCK",
  "android.permission.VIBRATE",
  "android.permission.USE_BIOMETRIC",
  "android.permission.USE_FINGERPRINT",
  "android.permission.CAMERA",
  "android.permission.RECORD_AUDIO",
  "android.permission.INTERNET",
  "android.permission.ACCESS_NETWORK_STATE",
  // Bluetooth watches: Android 12+ needs SCAN/CONNECT, older Android needs location for BLE scans
  "android.permission.BLUETOOTH_SCAN",
  "android.permission.BLUETOOTH_CONNECT",
  "android.permission.BLUETOOTH",
  "android.permission.BLUETOOTH_ADMIN",
  "android.permission.ACCESS_FINE_LOCATION",
  "android.permission.ACCESS_COARSE_LOCATION",
];
const missing = permissions.filter((p) => !xml.includes(`"${p}"`));
if (missing.length) {
  xml = xml.replace(/<application/, `${missing.map((p) => `<uses-permission android:name="${p}" />`).join("\n    ")}\n\n    <application`);
}

if (!xml.includes("android.hardware.bluetooth_le")) {
  xml = xml.replace(/<application/, `<uses-feature android:name="android.hardware.bluetooth_le" android:required="false" />\n\n    <application`);
}

// Push notifications need the Firebase config file from the Firebase console
if (existsSync("resources/android/google-services.json")) {
  copyFileSync("resources/android/google-services.json", "android/app/google-services.json");
  console.log("✓ Firebase google-services.json qo‘shildi.");
} else if (!existsSync("android/app/google-services.json")) {
  console.warn("⚠ android/app/google-services.json yo‘q — Firebase konsolidan (med-all-5d132, paket uz.medall.app) yuklab qo‘ying, aks holda push ishlamaydi.");
}

// Google / Microsoft sign-in returns to the app through uz.medall.app://app-auth
if (!xml.includes('android:host="app-auth"')) {
  const filter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="uz.medall.app" android:host="app-auth" />
            </intent-filter>`;
  xml = xml.replace(/(<activity[^>]*android:name="\.?MainActivity"[\s\S]*?<\/intent-filter>)/, `$1${filter}`);
}

// Single task keeps one app window when the browser hands the sign-in back.
// Android package visibility lets AppLauncher detect Jitsi without launching an app store.
if (!xml.includes('<package android:name="org.jitsi.meet"')) {
  if (xml.includes("<queries>")) xml = xml.replace("<queries>", '<queries>\n        <package android:name="org.jitsi.meet" />');
  else xml = xml.replace("<application", '<queries><package android:name="org.jitsi.meet" /></queries>\n    <application');
}
xml = xml.replace(/android:launchMode="[^"]*"/, 'android:launchMode="singleTask"');

// FCM displays server notifications while the WebView is stopped.
if (!xml.includes('com.google.firebase.messaging.default_notification_channel_id')) {
  xml = xml.replace('</application>', '<meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="med_all_push" />\n    </application>');
}

writeFileSync(file, xml);
console.log(`✓ AndroidManifest yangilandi (${missing.length} ta ruxsat qo‘shildi, Google qaytish havolasi tayyor).`);

// Call detection: the app locks while the phone rings or a call is in progress.
// Reads only the audio mode, so no phone permission is requested from the user.
const findMainActivity = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = `${dir}/${entry.name}`;
    if (entry.isDirectory()) { const found = findMainActivity(full); if (found) return found; }
    else if (entry.name === "MainActivity.java") return full;
  }
  return null;
};
const javaRoot = "android/app/src/main/java";
const mainActivity = existsSync(javaRoot) ? findMainActivity(javaRoot) : null;
if (!mainActivity) {
  console.warn("⚠ MainActivity.java topilmadi — qo‘ng‘iroq paytidagi qulf qo‘shilmadi.");
} else {
  let main = readFileSync(mainActivity, "utf8");
  const pkg = main.match(/^\s*package\s+([\w.]+)\s*;/m)?.[1];
  // Capacitor only finds in-app plugins that MainActivity registers before super.onCreate.
  const register = (cls) => {
    if (!pkg) return false;
    if (main.includes(`${cls}.class`)) return true;
    if (/super\.onCreate\(/.test(main)) {
      main = main.replace(/([ \t]*)super\.onCreate\(/, `$1registerPlugin(${cls}.class);\n$1super.onCreate(`);
    } else if (/extends\s+BridgeActivity\s*\{/.test(main)) {
      main = main.replace(/extends\s+BridgeActivity\s*\{/, `extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(${cls}.class);
        super.onCreate(savedInstanceState);
    }
`);
    } else return false;
    writeFileSync(mainActivity, main);
    return true;
  };
  const registered = register("CallStatePlugin");
  if (pkg && registered) {
    writeFileSync(mainActivity.replace(/MainActivity\.java$/, "CallStatePlugin.java"), `package ${pkg};

import android.content.Context;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Reports ringing / phone call / internet call from the audio mode (no permission needed). */
@CapacitorPlugin(name = "CallState")
public class CallStatePlugin extends Plugin {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private String last = "";
    private boolean watching = false;
    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (!watching) return;
            publish();
            handler.postDelayed(this, 1000);
        }
    };

    private String read() {
        try {
            AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            if (audio == null) return "idle";
            int mode = audio.getMode();
            if (mode == AudioManager.MODE_RINGTONE || mode == 4) return "ringing";
            if (mode == AudioManager.MODE_IN_CALL) return "call";
            if (mode == AudioManager.MODE_IN_COMMUNICATION) return "voip";
            return "idle";
        } catch (Exception e) {
            return "idle";
        }
    }

    private void publish() {
        String state = read();
        if (state.equals(last)) return;
        last = state;
        JSObject data = new JSObject();
        data.put("state", state);
        notifyListeners("callStateChange", data, true);
    }

    private void start() {
        if (watching) return;
        watching = true;
        handler.post(tick);
    }

    private void stop() {
        watching = false;
        handler.removeCallbacks(tick);
    }

    @Override
    public void load() {
        start();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        start();
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        stop();
    }

    @Override
    protected void handleOnDestroy() {
        stop();
        super.handleOnDestroy();
    }

    @PluginMethod
    public void getState(PluginCall call) {
        JSObject data = new JSObject();
        data.put("state", read());
        call.resolve(data);
    }
}
`);
    console.log("✓ Qo‘ng‘iroq paytidagi qulf (CallState) qo‘shildi.");
  } else {
    console.warn("⚠ MainActivity.java kutilgan ko‘rinishda emas — qo‘ng‘iroq paytidagi qulf qo‘shilmadi.");
  }

  // Home screen widget: its code and layouts live in resources/android/widget and are copied on every run.
  const widgetSrc = "resources/android/widget";
  if (pkg && register("MedAllWidgetPlugin")) {
    const javaDir = mainActivity.replace(/\/MainActivity\.java$/, "");
    for (const f of readdirSync(`${widgetSrc}/java`)) {
      writeFileSync(`${javaDir}/${f}`, readFileSync(`${widgetSrc}/java/${f}`, "utf8").replace("__PKG__", pkg));
    }
    cpSync(`${widgetSrc}/res`, "android/app/src/main/res", { recursive: true });
    let manifest = readFileSync(file, "utf8");
    if (!manifest.includes("MedAllWidgetProvider")) {
      manifest = manifest.replace("</application>", `    <receiver android:name="${pkg}.MedAllWidgetProvider" android:exported="false" android:label="Med ALL">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/medall_widget_info" />
        </receiver>
    </application>`);
      writeFileSync(file, manifest);
    }
    console.log("✓ Bosh ekran vidjeti qo‘shildi.");
  } else {
    console.warn("⚠ MainActivity.java kutilgan ko‘rinishda emas — bosh ekran vidjeti qo‘shilmadi.");
  }
}

// Custom reminder sounds (Android reads them from res/raw by file name).
const rawDir = "android/app/src/main/res/raw";
mkdirSync(rawDir, { recursive: true });
for (const f of readdirSync("resources/android/raw")) copyFileSync(`resources/android/raw/${f}`, `${rawDir}/${f}`);
console.log("✓ Eslatma ovozlari qo‘shildi.");
