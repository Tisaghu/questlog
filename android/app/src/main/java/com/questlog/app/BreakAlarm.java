package com.questlog.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Map;

/**
 * Break-timer alarms scheduled with AlarmManager.setAlarmClock: the same mechanism alarm-clock apps use,
 * so Doze / battery saving never delays them and they fire even if Questlog's process is gone.
 * Each alert is persisted so it can be re-armed after a reboot.
 */
public class BreakAlarm extends BroadcastReceiver {
    private static final String PREFS = "questlog_break_alarms";
    private static final String ACTION_FIRE = "questlog.BREAK_ALARM";
    private static final String ACTION_SILENCE = "questlog.BREAK_SILENCE";
    private static final String POSTED = "posted_";

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static PendingIntent fireIntent(Context ctx, int nid, JSONObject alert) {
        Intent i = new Intent(ctx, BreakAlarm.class).setAction(ACTION_FIRE);
        if (alert != null) i.putExtra("alert", alert.toString());
        return PendingIntent.getBroadcast(ctx, nid, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent openIntent(Context ctx, int nid, String breakId) {
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        open.setAction("questlog.break." + nid);
        open.putExtra(TimerNotificationPlugin.EXTRA_ACTION, "break");
        open.putExtra(TimerNotificationPlugin.EXTRA_ACTIVITY, breakId);
        return PendingIntent.getActivity(ctx, nid, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** alert: {nid, at, title, body, ongoing, breakId} */
    static void arm(Context ctx, JSONObject alert) {
        int nid = alert.optInt("nid");
        long at = alert.optLong("at");
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = fireIntent(ctx, nid, alert);
        try {
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, openIntent(ctx, nid, alert.optString("breakId"))), pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
        prefs(ctx).edit().putString(String.valueOf(nid), alert.toString()).apply();
    }

    static void cancel(Context ctx, int nid) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(fireIntent(ctx, nid, null));
        NotificationManagerCompat.from(ctx).cancel(nid);
        prefs(ctx).edit().remove(String.valueOf(nid)).remove(POSTED + nid).apply();
    }

    /** stop the ringing for a break: cancel its pending nags and re-post shown alerts silently */
    static void silence(Context ctx, String breakId) {
        SharedPreferences p = prefs(ctx);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        for (Map.Entry<String, ?> en : p.getAll().entrySet()) {
            try {
                JSONObject a = new JSONObject(String.valueOf(en.getValue()));
                if (!breakId.equals(a.optString("breakId"))) continue;
                if (en.getKey().startsWith(POSTED)) {
                    // removing the notification is the only reliable way to stop a looping (insistent) alarm sound;
                    // then leave a quiet reminder on the silent channel
                    if (a.optBoolean("silent")) continue; // already the quiet reminder
                    NotificationManagerCompat.from(ctx).cancel(a.optInt("nid"));
                    a.put("insistent", false);
                    a.put("silent", true);
                    post(ctx, a);
                } else {
                    if (am != null) am.cancel(fireIntent(ctx, a.optInt("nid"), null));
                    p.edit().remove(en.getKey()).apply();
                }
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String action = intent.getAction();
        if (ACTION_SILENCE.equals(action)) {
            String id = intent.getStringExtra("breakId");
            if (id != null) silence(ctx, id);
            return;
        }
        if (ACTION_FIRE.equals(action)) {
            try {
                JSONObject a = new JSONObject(intent.getStringExtra("alert"));
                prefs(ctx).edit().remove(String.valueOf(a.optInt("nid"))).apply();
                post(ctx, a);
            } catch (Exception ignored) {
            }
            return;
        }
        // boot / app update: re-arm alarms that are still in the future
        long now = System.currentTimeMillis();
        for (Map.Entry<String, ?> en : prefs(ctx).getAll().entrySet()) {
            if (en.getKey().startsWith(POSTED)) continue;
            try {
                JSONObject a = new JSONObject(String.valueOf(en.getValue()));
                if (a.optLong("at") > now) arm(ctx, a);
                else prefs(ctx).edit().remove(String.valueOf(a.optInt("nid"))).apply();
            } catch (Exception ignored) {
            }
        }
    }

    private static void post(Context ctx, JSONObject a) {
        TimerNotificationPlugin.ensureBreakChannel(ctx);
        int nid = a.optInt("nid");
        boolean ongoing = a.optBoolean("ongoing");
        boolean silent = a.optBoolean("silent");
        String breakId = a.optString("breakId");
        Intent si = new Intent(ctx, BreakAlarm.class).setAction(ACTION_SILENCE).putExtra("breakId", breakId);
        PendingIntent silencePi = PendingIntent.getBroadcast(ctx, nid + 1, si, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, silent ? TimerNotificationPlugin.BREAK_QUIET : TimerNotificationPlugin.breakChannelId(ctx))
                .setSmallIcon(R.drawable.ic_stat_quest)
                .setContentTitle(a.optString("title"))
                .setContentText(a.optString("body"))
                .setPriority(silent ? NotificationCompat.PRIORITY_LOW : NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setColor(0xFF8B5CF6)
                .setOngoing(ongoing) // not ongoing by default: Phone Link only mirrors regular notifications to the PC
                .setAutoCancel(true)
                .setOnlyAlertOnce(false)
                .setContentIntent(openIntent(ctx, nid, breakId))
                .setSilent(silent);
        if (!silent) b.addAction(0, "🔕 Silence", silencePi);
        Notification n = b.build();
        // repeat the alarm sound until it's opened, dismissed or the break is handled
        if (a.optBoolean("insistent")) n.flags |= Notification.FLAG_INSISTENT;
        try {
            NotificationManagerCompat.from(ctx).notify(nid, n);
            prefs(ctx).edit().putString(POSTED + nid, a.toString()).apply();
        } catch (SecurityException ignored) {
        }
    }
}
