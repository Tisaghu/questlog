package com.questlog.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.PowerManager;
import android.os.SystemClock;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

/**
 * Background screen-time nudges. A non-wakeup alarm ticks about once a minute while the screen is on
 * (it never wakes a sleeping phone). Each tick reads today's foreground usage of the watched apps and
 * posts gentle notifications for long continuous sessions and daily-limit thresholds.
 */
public class UsageWatcher extends BroadcastReceiver {
    private static final String PREFS = "questlog_usage_watch";
    private static final String CHANNEL = "usage_nudges";
    private static final long INTERVAL = 60_000;
    private static final long MERGE_GAP = 120_000;
    private static final int NOTIF_BASE = 880000;

    // UsageEvents.Event types
    private static final int RESUMED = 1, PAUSED = 2, SCREEN_OFF = 16, KEYGUARD = 17, STOPPED = 23, SHUTDOWN = 26;

    // ---------- config / scheduling ----------
    public static void configure(Context ctx, String json) {
        prefs(ctx).edit().putString("config", json).apply();
        JSONObject cfg = config(ctx);
        if (cfg != null && cfg.optBoolean("enabled") && cfg.optJSONArray("apps") != null && cfg.optJSONArray("apps").length() > 0) {
            createChannel(ctx);
            schedule(ctx, 5_000);
        } else {
            cancel(ctx);
        }
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static JSONObject config(Context ctx) {
        try {
            String s = prefs(ctx).getString("config", null);
            return s == null ? null : new JSONObject(s);
        } catch (Exception e) {
            return null;
        }
    }

    private static PendingIntent tickIntent(Context ctx) {
        Intent i = new Intent(ctx, UsageWatcher.class).setAction("questlog.USAGE_TICK");
        return PendingIntent.getBroadcast(ctx, 4242, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void schedule(Context ctx, long delay) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        long at = SystemClock.elapsedRealtime() + delay;
        // ELAPSED_REALTIME (non-wakeup): while the phone sleeps the tick simply waits until the screen is back on
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.set(AlarmManager.ELAPSED_REALTIME, at, tickIntent(ctx));
            else am.setExact(AlarmManager.ELAPSED_REALTIME, at, tickIntent(ctx));
        } catch (SecurityException e) {
            am.set(AlarmManager.ELAPSED_REALTIME, at, tickIntent(ctx));
        }
    }

    static void cancel(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(tickIntent(ctx));
    }

    private static void createChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Screen time nudges", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Gentle reminders about time spent in your time-sink apps");
        ch.setSound(null, null);
        ch.enableVibration(true);
        ch.setVibrationPattern(new long[]{0, 180, 120, 180});
        nm.createNotificationChannel(ch);
    }

    // ---------- tick ----------
    @Override
    public void onReceive(Context ctx, Intent intent) {
        JSONObject cfg = config(ctx);
        if (cfg == null || !cfg.optBoolean("enabled")) return;
        try {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            if (pm == null || pm.isInteractive()) {
                autoStop(ctx, cfg);
                if (cfg.optBoolean("nudges", true)) check(ctx, cfg);
            }
        } catch (Exception ignored) {
        }
        JSONArray stopOn = cfg.optJSONArray("stopOn");
        schedule(ctx, stopOn != null && stopOn.length() > 0 ? 30_000 : INTERVAL);
    }

    private static long startOfDay(long t) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(t);
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 0);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        return c.getTimeInMillis();
    }

    private static class Sess {
        String pkg;
        long start, end;
        boolean ongoing;
    }

    /** foreground sessions of the given packages in [from, to] */
    static List<Sess> sessions(Context ctx, Set<String> want, long from, long to) {
        List<Sess> out = new ArrayList<>();
        UsageStatsManager usm = (UsageStatsManager) ctx.getSystemService(Context.USAGE_STATS_SERVICE);
        if (usm == null) return out;
        UsageEvents events = usm.queryEvents(from, to);
        Map<String, Long> open = new HashMap<>();
        UsageEvents.Event e = new UsageEvents.Event();
        while (events.hasNextEvent()) {
            events.getNextEvent(e);
            int type = e.getEventType();
            long ts = e.getTimeStamp();
            if (type == SCREEN_OFF || type == KEYGUARD || type == SHUTDOWN) {
                for (Map.Entry<String, Long> en : open.entrySet()) out.add(sess(en.getKey(), en.getValue(), ts, false));
                open.clear();
                continue;
            }
            String pkg = e.getPackageName();
            if (pkg == null || !want.contains(pkg)) continue;
            if (type == RESUMED) {
                if (!open.containsKey(pkg)) open.put(pkg, ts);
            } else if (type == PAUSED || type == STOPPED) {
                Long s = open.remove(pkg);
                if (s != null && ts > s) out.add(sess(pkg, s, ts, false));
            }
        }
        for (Map.Entry<String, Long> en : open.entrySet()) out.add(sess(en.getKey(), en.getValue(), to, true));
        out.sort((a, b) -> Long.compare(a.start, b.start));
        return out;
    }

    private static Sess sess(String pkg, long s, long e, boolean ongoing) {
        Sess x = new Sess();
        x.pkg = pkg;
        x.start = s;
        x.end = e;
        x.ongoing = ongoing;
        return x;
    }

    private static String dur(long minutes) {
        if (minutes < 60) return minutes + "m";
        long h = minutes / 60, m = minutes % 60;
        return m == 0 ? h + "h" : h + "h " + m + "m";
    }

    /**
     * Good timers marked "stop when I open a time-sink app": once a watched app is opened after the timer
     * started, take the timer out of the shade and say so. The app itself backdates the stop next time it opens.
     */
    private static void autoStop(Context ctx, JSONObject cfg) throws Exception {
        JSONArray stopOn = cfg.optJSONArray("stopOn");
        if (stopOn == null || stopOn.length() == 0) return;
        JSONArray apps = cfg.getJSONArray("apps");
        Map<String, String> labels = new HashMap<>();
        for (int i = 0; i < apps.length(); i++) labels.put(apps.getJSONObject(i).getString("pkg"), apps.getJSONObject(i).optString("label", "a tracked app"));
        if (labels.isEmpty()) return;
        long from = Long.MAX_VALUE;
        for (int i = 0; i < stopOn.length(); i++) from = Math.min(from, stopOn.getJSONObject(i).getLong("start"));
        long now = System.currentTimeMillis();
        List<Sess> all = sessions(ctx, labels.keySet(), from, now);
        SharedPreferences p = prefs(ctx);
        Set<String> done = new HashSet<>(p.getStringSet("autoStopped", new HashSet<>()));
        boolean changed = false;
        for (int i = 0; i < stopOn.length(); i++) {
            JSONObject t = stopOn.getJSONObject(i);
            String id = t.getString("activityId");
            long start = t.getLong("start");
            String key = id + ":" + start;
            if (done.contains(key)) continue;
            Sess hit = null;
            for (Sess s : all) {
                if (s.start >= start && (s.ongoing || s.end - s.start >= 15_000)) {
                    hit = s;
                    break;
                }
            }
            if (hit == null) continue;
            done.add(key);
            changed = true;
            // remove its running-timer notification (the first timer is held by the foreground service)
            int nid = 770000 + Math.abs(id.hashCode() % 100000);
            if (TimerService.pending != null && TimerService.pendingId == nid) {
                TimerService.pending = null;
                ctx.stopService(new Intent(ctx, TimerService.class));
            }
            NotificationManagerCompat.from(ctx).cancel(nid);
            long mins = Math.max(0, (hit.start - start) / 60000);
            java.text.DateFormat tf = android.text.format.DateFormat.getTimeFormat(ctx);
            notify(ctx, NOTIF_BASE + 500 + Math.abs(id.hashCode() % 400),
                    "📵 " + t.optString("emoji", "") + " " + t.optString("name", "Timer") + " stopped",
                    "You opened " + labels.get(hit.pkg) + " at " + tf.format(new java.util.Date(hit.start)) + ". Your " + dur(mins) + " before that still count.");
        }
        if (changed) {
            // keep only keys for timers that are still configured
            Set<String> keep = new HashSet<>();
            for (int i = 0; i < stopOn.length(); i++) keep.add(stopOn.getJSONObject(i).getString("activityId") + ":" + stopOn.getJSONObject(i).getLong("start"));
            done.retainAll(keep);
            p.edit().putStringSet("autoStopped", done).apply();
        }
    }

    private static void check(Context ctx, JSONObject cfg) throws Exception {
        JSONArray apps = cfg.getJSONArray("apps");
        int sessionStep = cfg.optInt("sessionMin", 15);
        boolean dailyAlerts = cfg.optBoolean("dailyAlerts", true);
        JSONArray deeds = cfg.optJSONArray("deeds");

        Map<String, JSONObject> byPkg = new HashMap<>();
        for (int i = 0; i < apps.length(); i++) {
            JSONObject a = apps.getJSONObject(i);
            byPkg.put(a.getString("pkg"), a);
        }
        long now = System.currentTimeMillis();
        long day0 = startOfDay(now);
        String dayKey = String.valueOf(day0);
        List<Sess> all = sessions(ctx, byPkg.keySet(), day0, now);

        // notified keys, reset daily
        SharedPreferences p = prefs(ctx);
        Set<String> notified = new HashSet<>();
        if (dayKey.equals(p.getString("notifiedDay", ""))) notified.addAll(p.getStringSet("notified", new HashSet<>()));
        boolean changed = false;

        // group by activity
        Map<String, List<Sess>> byAct = new HashMap<>();
        for (Sess s : all) {
            JSONObject a = byPkg.get(s.pkg);
            if (a == null) continue;
            String act = a.getString("activityId");
            if (!byAct.containsKey(act)) byAct.put(act, new ArrayList<>());
            byAct.get(act).add(s);
        }

        for (Map.Entry<String, List<Sess>> en : byAct.entrySet()) {
            String act = en.getKey();
            List<Sess> list = en.getValue();
            JSONObject info = byPkg.get(list.get(0).pkg);
            String name = info.optString("activityName", "Screen time");
            String emoji = info.optString("emoji", "📱");
            int limit = info.optInt("limitMin", 0);
            int extraToday = info.optInt("extraTodayMin", 0); // manually tracked minutes today (from the app)

            long totalMs = 0;
            for (Sess s : list) totalMs += s.end - s.start;
            long total = totalMs / 60000 + extraToday;

            // current continuous session (apps of this activity, gaps < 2 min merged)
            Sess last = list.get(list.size() - 1);
            long curStart = last.start;
            for (int i = list.size() - 2; i >= 0; i--) {
                if (curStart - list.get(i).end <= MERGE_GAP) curStart = list.get(i).start;
                else break;
            }
            boolean active = last.ongoing || now - last.end < 60_000;
            long curMin = active ? (now - curStart) / 60000 : 0;
            String appLabel = byPkg.get(last.pkg).optString("label", name);

            String title = null, body = null;

            // daily limit thresholds (most severe new one wins)
            if (dailyAlerts && limit > 0) {
                if (total >= limit) {
                    long over = total - limit;
                    long n = over / 15;
                    String k100 = "d:" + act + ":100";
                    if (!notified.contains(k100)) {
                        title = "🚨 " + name + " limit reached";
                        body = "That's your " + dur(limit) + " for today. Every extra minute costs your hero HP now.";
                        notified.add(k100);
                        notified.add("d:" + act + ":50");
                        notified.add("d:" + act + ":75");
                        changed = true;
                    } else if (n >= 1 && notified.add("o:" + act + ":" + n)) {
                        title = "🚨 " + dur(over) + " over your " + name + " limit";
                        body = dur(total) + " today. Your hero is taking damage. Time to stop?";
                        changed = true;
                    }
                } else if (limit >= 20 && limit - total <= 5 && notified.add("d:" + act + ":5left")) {
                    notified.add("d:" + act + ":50");
                    notified.add("d:" + act + ":75");
                    title = "⚠️ " + (limit - total) + " min of " + name + " left";
                    body = "Start wrapping up. After " + dur(limit) + " your hero starts taking damage.";
                    changed = true;
                } else if (total * 100 >= limit * 75L && notified.add("d:" + act + ":75")) {
                    notified.add("d:" + act + ":50");
                    title = emoji + " " + name + ": " + dur(total) + " today";
                    body = dur(limit - total) + " left before your " + dur(limit) + " limit.";
                    changed = true;
                } else if (total * 100 >= limit * 50L && notified.add("d:" + act + ":50")) {
                    title = emoji + " " + name + ": " + dur(total) + " today";
                    body = "Halfway to your " + dur(limit) + " limit.";
                    changed = true;
                }
            }

            // continuous-session check-ins
            if (title == null && sessionStep > 0 && active && curMin >= sessionStep) {
                long n = curMin / sessionStep;
                if (notified.add("s:" + act + ":" + curStart + ":" + n)) {
                    changed = true;
                    String deed = deeds != null && deeds.length() > 0 ? deeds.optString(new Random().nextInt(deeds.length())) : "drink some water";
                    if (n == 1) {
                        title = "⏳ " + dur(curMin) + " on " + appLabel;
                        body = "Quick check-in: still worth it? Maybe time for " + deed + ".";
                    } else if (n == 2) {
                        title = "⏳ " + dur(curMin) + " straight on " + appLabel;
                        body = "That's a while. How about a break: " + deed + "?";
                    } else {
                        title = "🛑 " + dur(curMin) + " on " + appLabel;
                        body = "Time to put it down. " + deed + " would earn you XP!";
                    }
                }
            }

            if (title != null) notify(ctx, NOTIF_BASE + Math.abs(act.hashCode() % 1000), title, body);
        }

        if (changed) p.edit().putString("notifiedDay", dayKey).putStringSet("notified", notified).apply();
    }

    private static void notify(Context ctx, int id, String title, String body) {
        createChannel(ctx);
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        open.setAction("questlog.nudge");
        open.putExtra(TimerNotificationPlugin.EXTRA_ACTION, "track");
        PendingIntent pi = PendingIntent.getActivity(ctx, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new NotificationCompat.Builder(ctx, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_quest)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build();
        try {
            NotificationManagerCompat.from(ctx).notify(id, n);
        } catch (SecurityException ignored) {
        }
    }
}
