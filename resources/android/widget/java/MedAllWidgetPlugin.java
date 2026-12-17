package __PKG__;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.json.JSONArray;

/** Lets the app hand times and the health score to the home screen widget and share the "taken" marks. */
@CapacitorPlugin(name = "MedAllWidget")
public class MedAllWidgetPlugin extends Plugin {
    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(MedAllWidgetProvider.PREFS, Context.MODE_PRIVATE);
    }

    private ComponentName provider() {
        return new ComponentName(getContext(), MedAllWidgetProvider.class);
    }

    @PluginMethod
    public void setData(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("data is required");
            return;
        }
        prefs().edit().putString(MedAllWidgetProvider.KEY_DATA, data).commit();
        MedAllWidgetProvider.updateAll(getContext());
        call.resolve();
    }

    @PluginMethod
    public void getData(PluginCall call) {
        JSObject out = new JSObject();
        out.put("data", prefs().getString(MedAllWidgetProvider.KEY_DATA, ""));
        call.resolve(out);
    }

    @PluginMethod
    public void getTaken(PluginCall call) {
        String day = MedAllWidgetProvider.today();
        List<String> keys = new ArrayList<>(MedAllWidgetState.takenOn(prefs().getString(MedAllWidgetProvider.KEY_TAKEN, "{}"), day));
        Collections.sort(keys);
        JSObject out = new JSObject();
        out.put("day", day);
        out.put("keys", new JSONArray(keys).toString());
        call.resolve(out);
    }

    @PluginMethod
    public void setTaken(PluginCall call) {
        String key = call.getString("key");
        if (key == null || key.isEmpty()) {
            call.reject("key is required");
            return;
        }
        MedAllWidgetProvider.setTaken(getContext(), key, Boolean.TRUE.equals(call.getBoolean("taken", true)));
        MedAllWidgetProvider.updateAll(getContext());
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        JSObject out = new JSObject();
        out.put("placed", manager != null && manager.getAppWidgetIds(provider()).length > 0);
        out.put("canPin", manager != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager.isRequestPinAppWidgetSupported());
        call.resolve(out);
    }

    @PluginMethod
    public void requestPin(PluginCall call) {
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        boolean started = manager != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && manager.isRequestPinAppWidgetSupported() && manager.requestPinAppWidget(provider(), null, null);
        JSObject out = new JSObject();
        out.put("started", started);
        call.resolve(out);
    }
}
