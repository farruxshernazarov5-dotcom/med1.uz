package __PKG__;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * What the home screen widget shows at a given moment.
 * It works with times only: medicine and doctor names never reach the widget.
 */
final class MedAllWidgetState {
    /** A dose nobody marked stays on the widget this long after its time, then the next one shows. */
    static final long OVERDUE_MS = 3 * 60 * 60 * 1000L;
    /** A visit stays "today's visit" for an hour after it starts. */
    static final long VISIT_GRACE_MS = 60 * 60 * 1000L;
    private static final String[] MONTHS = {"yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"};

    static final class Dose {
        String key;
        String time;
        long at;
        boolean taken;
    }

    /** False until the app has sent data for a signed-in account. */
    boolean ready;
    /** False when the app has never sent anything (widget added before the first launch). */
    boolean hasData;
    int score = -1;
    long updatedAt;
    final List<Dose> today = new ArrayList<>();
    int takenCount;
    Dose next;
    boolean nextToday;
    boolean nextOverdue;
    String todayVisit;
    String nextVisit;
    final List<String> upcoming = new ArrayList<>();
    /** When the picture changes without any new data (a dose expires, midnight). */
    long nextChangeAt;

    static String dayKey(long at, TimeZone tz) {
        Calendar c = Calendar.getInstance(tz);
        c.setTimeInMillis(at);
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    static String clock(long at, TimeZone tz) {
        Calendar c = Calendar.getInstance(tz);
        c.setTimeInMillis(at);
        return String.format(Locale.US, "%02d:%02d", c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE));
    }

    static String shortDate(long at, TimeZone tz) {
        Calendar c = Calendar.getInstance(tz);
        c.setTimeInMillis(at);
        return c.get(Calendar.DAY_OF_MONTH) + "-" + MONTHS[c.get(Calendar.MONTH)];
    }

    private static long startOfDay(long at, TimeZone tz, int addDays) {
        Calendar c = Calendar.getInstance(tz);
        c.setTimeInMillis(at);
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 0);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        c.add(Calendar.DAY_OF_YEAR, addDays);
        return c.getTimeInMillis();
    }

    private static long atClock(long dayStart, TimeZone tz, int hour, int minute) {
        Calendar c = Calendar.getInstance(tz);
        c.setTimeInMillis(dayStart);
        c.set(Calendar.HOUR_OF_DAY, hour);
        c.set(Calendar.MINUTE, minute);
        return c.getTimeInMillis();
    }

    /** Keys marked as taken on the given day. */
    static Set<String> takenOn(String takenJson, String day) {
        Set<String> out = new HashSet<>();
        try {
            JSONArray list = new JSONObject(takenJson == null || takenJson.isEmpty() ? "{}" : takenJson).optJSONArray(day);
            if (list != null) for (int i = 0; i < list.length(); i++) out.add(list.optString(i));
        } catch (Exception ignored) {
            // A damaged store counts as "nothing taken".
        }
        return out;
    }

    /** Marks or unmarks one dose for a day and drops days older than a week. */
    static String mark(String takenJson, String day, String oldestDay, String key, boolean taken) {
        JSONObject store;
        try {
            store = new JSONObject(takenJson == null || takenJson.isEmpty() ? "{}" : takenJson);
        } catch (Exception e) {
            store = new JSONObject();
        }
        try {
            Set<String> keys = takenOn(store.toString(), day);
            if (taken) keys.add(key); else keys.remove(key);
            List<String> stale = new ArrayList<>();
            for (Iterator<String> it = store.keys(); it.hasNext();) {
                String d = it.next();
                if (d.compareTo(oldestDay) < 0) stale.add(d);
            }
            for (String d : stale) store.remove(d);
            List<String> sorted = new ArrayList<>(keys);
            Collections.sort(sorted);
            store.put(day, new JSONArray(sorted));
        } catch (Exception ignored) {
            // Keep the previous store.
        }
        return store.toString();
    }

    static MedAllWidgetState compute(String dataJson, String takenJson, long now, TimeZone tz) {
        MedAllWidgetState s = new MedAllWidgetState();
        final long dayStart = startOfDay(now, tz, 0);
        final long dayEnd = startOfDay(now, tz, 1);
        s.nextChangeAt = dayEnd;
        JSONObject data;
        try {
            data = new JSONObject(dataJson);
        } catch (Exception e) {
            return s;
        }
        s.hasData = true;
        if (!data.optBoolean("signedIn", false)) return s;
        s.ready = true;
        s.updatedAt = data.optLong("updatedAt", 0);
        if (!data.isNull("score")) {
            int raw = data.optInt("score", -1);
            s.score = raw < 0 ? -1 : Math.min(100, raw);
        }

        Set<String> taken = takenOn(takenJson, dayKey(now, tz));
        JSONArray meds = data.optJSONArray("meds");
        for (int i = 0; meds != null && i < meds.length(); i++) {
            JSONObject m = meds.optJSONObject(i);
            if (m == null) continue;
            String time = m.optString("t", "");
            String key = m.optString("k", "");
            if (key.isEmpty() || !time.matches("([01]\\d|2[0-3]):[0-5]\\d")) continue;
            Dose d = new Dose();
            d.key = key;
            d.time = time;
            d.at = atClock(dayStart, tz, Integer.parseInt(time.substring(0, 2)), Integer.parseInt(time.substring(3)));
            d.taken = taken.contains(key);
            s.today.add(d);
        }
        Collections.sort(s.today, new Comparator<Dose>() {
            @Override
            public int compare(Dose a, Dose b) {
                return a.at != b.at ? Long.compare(a.at, b.at) : a.key.compareTo(b.key);
            }
        });
        for (Dose d : s.today) {
            if (d.taken) {
                s.takenCount++;
                continue;
            }
            if (d.at + OVERDUE_MS <= now || s.next != null) continue;
            s.next = d;
            s.nextToday = true;
            s.nextOverdue = d.at <= now;
            s.nextChangeAt = Math.min(s.nextChangeAt, s.nextOverdue ? d.at + OVERDUE_MS : d.at);
        }
        if (s.next == null && !s.today.isEmpty()) s.next = s.today.get(0);

        List<Long> visits = new ArrayList<>();
        JSONArray appts = data.optJSONArray("appts");
        for (int i = 0; appts != null && i < appts.length(); i++) {
            long at = appts.optLong(i, 0);
            if (at >= dayStart && at + VISIT_GRACE_MS > now) visits.add(at);
        }
        Collections.sort(visits);
        final long tomorrowEnd = startOfDay(now, tz, 2);
        for (long at : visits) {
            if (at < dayEnd && s.todayVisit == null) {
                s.todayVisit = clock(at, tz);
                s.nextChangeAt = Math.min(s.nextChangeAt, at + VISIT_GRACE_MS);
                continue;
            }
            String day = at < dayEnd ? "Bugun" : at < tomorrowEnd ? "Ertaga" : shortDate(at, tz);
            String label = day + " · " + clock(at, tz);
            if (s.nextVisit == null) s.nextVisit = label;
            if (s.upcoming.size() < 3) s.upcoming.add(label);
        }
        return s;
    }
}
