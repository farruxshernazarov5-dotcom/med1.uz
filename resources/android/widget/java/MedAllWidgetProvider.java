package __PKG__;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import java.util.TimeZone;

/** Med ALL home screen widget: health score, next medicine time and today's visit time. */
public class MedAllWidgetProvider extends AppWidgetProvider {
    static final String PREFS = "medall_widget";
    static final String KEY_DATA = "data";
    static final String KEY_TAKEN = "taken";
    static final String ACTION_TAKEN = "uz.medall.app.widget.TAKEN";
    static final String ACTION_REFRESH = "uz.medall.app.widget.REFRESH";
    private static final int EXPANDED_FROM_DP = 260;
    private static final int[] CHIPS = {R.id.mw_chip1, R.id.mw_chip2, R.id.mw_chip3, R.id.mw_chip4};
    private static final int[] VISITS = {R.id.mw_visit1, R.id.mw_visit2, R.id.mw_visit3};

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) render(context, manager, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        render(context, manager, id);
    }

    @Override
    public void onDisabled(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms != null) alarms.cancel(refreshIntent(context));
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (ACTION_TAKEN.equals(action)) {
            String key = intent.getStringExtra("key");
            String day = intent.getStringExtra("day");
            // A press on a widget drawn yesterday must not mark today's dose.
            if (key != null && today().equals(day)) setTaken(context, key, true);
            updateAll(context);
            return;
        }
        if (ACTION_REFRESH.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            updateAll(context);
            return;
        }
        super.onReceive(context, intent);
    }

    static String today() {
        return MedAllWidgetState.dayKey(System.currentTimeMillis(), TimeZone.getDefault());
    }

    static void setTaken(Context context, String key, boolean taken) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        TimeZone tz = TimeZone.getDefault();
        String oldest = MedAllWidgetState.dayKey(now - 7 * 24 * 60 * 60 * 1000L, tz);
        String next = MedAllWidgetState.mark(prefs.getString(KEY_TAKEN, "{}"), MedAllWidgetState.dayKey(now, tz), oldest, key, taken);
        prefs.edit().putString(KEY_TAKEN, next).commit();
    }

    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, MedAllWidgetProvider.class));
        for (int id : ids) render(context, manager, id);
    }

    private static PendingIntent open(Context context, String target) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("med1://widget/" + target), context, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent refreshIntent(Context context) {
        Intent intent = new Intent(context, MedAllWidgetProvider.class).setAction(ACTION_REFRESH);
        return PendingIntent.getBroadcast(context, 2, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static Bitmap ring(Context context, int score) {
        float density = context.getResources().getDisplayMetrics().density;
        int size = Math.max(1, Math.round(68 * density));
        float stroke = 7 * density;
        Bitmap bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(stroke);
        paint.setStrokeCap(Paint.Cap.ROUND);
        RectF box = new RectF(stroke / 2, stroke / 2, size - stroke / 2, size - stroke / 2);
        int accent = context.getColor(R.color.mw_accent);
        // A translucent track reads well on both the light and the dark card.
        paint.setColor((accent & 0x00FFFFFF) | 0x33000000);
        canvas.drawArc(box, 0, 360, false, paint);
        if (score > 0) {
            paint.setColor(accent);
            canvas.drawArc(box, -90, 360f * Math.min(100, score) / 100f, false, paint);
        }
        return bitmap;
    }

    static void render(Context context, AppWidgetManager manager, int id) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        TimeZone tz = TimeZone.getDefault();
        MedAllWidgetState s = MedAllWidgetState.compute(prefs.getString(KEY_DATA, ""), prefs.getString(KEY_TAKEN, "{}"), now, tz);
        String pkg = context.getPackageName();

        if (!s.ready) {
            RemoteViews empty = new RemoteViews(pkg, R.layout.medall_widget_empty);
            empty.setTextViewText(R.id.mw_empty_text, context.getString(s.hasData ? R.string.mw_sign_in : R.string.mw_open_app));
            empty.setTextViewText(R.id.mw_empty_button, context.getString(s.hasData ? R.string.mw_sign_in_button : R.string.mw_open_button));
            empty.setOnClickPendingIntent(R.id.mw_root, open(context, s.hasData ? "login" : "home"));
            manager.updateAppWidget(id, empty);
            return;
        }

        Bundle options = manager.getAppWidgetOptions(id);
        boolean portrait = context.getResources().getConfiguration().orientation != Configuration.ORIENTATION_LANDSCAPE;
        int height = options.getInt(portrait ? AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        int width = options.getInt(portrait ? AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 0);
        boolean expanded = height >= EXPANDED_FROM_DP;
        RemoteViews v = new RemoteViews(pkg, expanded ? R.layout.medall_widget_expanded : R.layout.medall_widget_compact);

        // Score ring
        v.setImageViewBitmap(R.id.mw_ring, ring(context, s.score));
        v.setTextViewText(R.id.mw_score, s.score >= 0 ? String.valueOf(s.score) : "—");
        v.setViewVisibility(R.id.mw_score_max, s.score >= 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.mw_score_caption, context.getString(s.score >= 0 ? R.string.mw_score : R.string.mw_score_none));

        // Next medicine: the time only
        boolean canMark = s.next != null && s.nextToday;
        v.setTextViewText(R.id.mw_dose_label, context.getString(canMark && s.nextOverdue ? R.string.mw_dose_overdue : R.string.mw_dose_next));
        v.setTextViewText(R.id.mw_dose_time, s.next == null ? context.getString(R.string.mw_dose_none)
                : s.nextToday ? s.next.time : context.getString(R.string.mw_tomorrow) + " " + s.next.time);
        v.setViewVisibility(R.id.mw_taken, canMark ? View.VISIBLE : View.GONE);
        if (canMark) {
            Intent taken = new Intent(context, MedAllWidgetProvider.class).setAction(ACTION_TAKEN)
                    .putExtra("key", s.next.key).putExtra("day", MedAllWidgetState.dayKey(now, tz));
            v.setOnClickPendingIntent(R.id.mw_taken, PendingIntent.getBroadcast(context, 1, taken, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }

        // Visit: the time only
        boolean hasToday = s.todayVisit != null;
        v.setTextViewText(R.id.mw_visit_label, context.getString(hasToday || s.nextVisit == null ? R.string.mw_visit_today : R.string.mw_visit_next));
        v.setTextViewText(R.id.mw_visit_time, hasToday ? s.todayVisit : s.nextVisit != null ? s.nextVisit : context.getString(R.string.mw_visit_none));

        // Narrow or short widgets drop decoration before they clip the times.
        boolean narrow = width > 0 && width < 290;
        v.setViewVisibility(R.id.mw_dose_icon, narrow ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.mw_visit_icon, narrow ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.mw_score_caption, !expanded && height > 0 && height < 150 ? View.GONE : View.VISIBLE);

        String updated = s.updatedAt <= 0 ? "" : context.getString(R.string.mw_updated) + " "
                + (MedAllWidgetState.dayKey(s.updatedAt, tz).equals(MedAllWidgetState.dayKey(now, tz))
                    ? MedAllWidgetState.clock(s.updatedAt, tz) : MedAllWidgetState.shortDate(s.updatedAt, tz));
        v.setTextViewText(R.id.mw_updated, updated);

        if (expanded) {
            int total = s.today.size();
            v.setTextViewText(R.id.mw_doses_count, total == 0 ? "" : s.takenCount + "/" + total + " " + context.getString(R.string.mw_taken_count));
            v.setViewVisibility(R.id.mw_doses_none, total == 0 ? View.VISIBLE : View.GONE);
            for (int i = 0; i < CHIPS.length; i++) {
                if (i >= total) {
                    v.setViewVisibility(CHIPS[i], View.GONE);
                    continue;
                }
                boolean more = i == CHIPS.length - 1 && total > CHIPS.length;
                MedAllWidgetState.Dose d = s.today.get(i);
                v.setViewVisibility(CHIPS[i], View.VISIBLE);
                v.setTextViewText(CHIPS[i], more ? "+" + (total - CHIPS.length + 1) : d.taken ? "✓ " + d.time : d.time);
                boolean done = !more && d.taken;
                v.setInt(CHIPS[i], "setBackgroundResource", done ? R.drawable.mw_chip_done_bg : R.drawable.mw_chip_bg);
                v.setTextColor(CHIPS[i], context.getColor(done ? R.color.mw_muted : R.color.mw_accent));
            }
            v.setViewVisibility(R.id.mw_visits_none, s.upcoming.isEmpty() ? View.VISIBLE : View.GONE);
            for (int i = 0; i < VISITS.length; i++) {
                boolean show = i < s.upcoming.size();
                v.setViewVisibility(VISITS[i], show ? View.VISIBLE : View.GONE);
                if (show) v.setTextViewText(VISITS[i], s.upcoming.get(i));
            }
            v.setOnClickPendingIntent(R.id.mw_doses_box, open(context, "meds"));
            v.setOnClickPendingIntent(R.id.mw_visits_box, open(context, "visits"));
        }

        v.setOnClickPendingIntent(R.id.mw_root, open(context, "home"));
        v.setOnClickPendingIntent(R.id.mw_score_box, open(context, "home"));
        v.setOnClickPendingIntent(R.id.mw_dose_row, open(context, "meds"));
        v.setOnClickPendingIntent(R.id.mw_visit_row, open(context, "visits"));
        manager.updateAppWidget(id, v);

        // Redraw when a dose expires or the day changes, even if the app stays closed.
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms != null && s.nextChangeAt > now) alarms.set(AlarmManager.RTC, s.nextChangeAt + 1000, refreshIntent(context));
    }
}
