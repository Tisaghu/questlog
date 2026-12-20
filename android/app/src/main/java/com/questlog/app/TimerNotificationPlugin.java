package com.questlog.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import androidx.activity.result.ActivityResult;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Shows an ongoing notification with a live chronometer for each running activity timer, with a Stop action.
 * - Default-importance (but silent) channel: main section of the shade, status-bar icon, shown on the lock screen.
 * - Public lock-screen visibility, so the timer is readable while locked.
 * - Pinned via a foreground service, so it can't be swiped away by accident.
 * - Requests Android 16 "Live Update" promotion: pinned to the top of the shade and lock screen, with a status-bar chip.
 * Also relays launcher-shortcut / notification actions to JS.
 */
@CapacitorPlugin(name = "TimerNotification")
public class TimerNotificationPlugin extends Plugin {
    private static final String CHANNEL = "running_timers_v2";
    private static final String OLD_CHANNEL = "active_timers";
    private static final String BREAK_CHANNEL = "break_alarm";
    private static final int BASE = 770000;
    private static final int RANGE = 100000;
    // Notification.EXTRA_REQUEST_PROMOTED_ONGOING (API 36); set as a raw extra so androidx.core doesn't need upgrading
    private static final String EXTRA_PROMOTED = "android.requestPromotedOngoing";
    public static final String EXTRA_ACTION = "questlog_action";
    public static final String EXTRA_ACTIVITY = "activityId";

    private JSObject pendingAction = null;
    private boolean serviceRunning = false;

    @Override
    public void load() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = getContext().getSystemService(NotificationManager.class);
            if (nm != null) {
                nm.deleteNotificationChannel(OLD_CHANNEL);
                NotificationChannel ch = new NotificationChannel(CHANNEL, "Running timers", NotificationManager.IMPORTANCE_DEFAULT);
                ch.setDescription("Pinned while an activity timer is running");
                ch.setShowBadge(false);
                ch.setSound(null, null);
                ch.enableVibration(false);
                ch.enableLights(false);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);

                nm.deleteNotificationChannel("breaks");
            }
        }
        ensureBreakChannel(getContext());
        if (getActivity() != null) capture(getActivity().getIntent());
    }

    static final String BREAK_QUIET = "break_quiet";
    private static final String SOUND_PREFS = "questlog_alarm_sound";

    /** current break alarm channel id: a channel's sound can't change after creation, so a new sound = a new channel */
    static String breakChannelId(android.content.Context ctx) {
        return ctx.getSharedPreferences(SOUND_PREFS, android.content.Context.MODE_PRIVATE).getString("channel", BREAK_CHANNEL);
    }

    /** chosen alarm sound: "" = silent (vibrate only), null = default alarm */
    static Uri chosenSound(android.content.Context ctx) {
        String s = ctx.getSharedPreferences(SOUND_PREFS, android.content.Context.MODE_PRIVATE).getString("uri", null);
        if (s == null) {
            Uri d = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            return d != null ? d : RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        }
        return s.isEmpty() ? null : Uri.parse(s);
    }

    /** Break timer alarm channel: alarm sound + long vibration + heads-up, visible on the lock screen. */
    static void ensureBreakChannel(android.content.Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        if (nm.getNotificationChannel(BREAK_QUIET) == null) {
            NotificationChannel q = new NotificationChannel(BREAK_QUIET, "Silenced break reminders", NotificationManager.IMPORTANCE_LOW);
            q.setDescription("A quiet reminder left behind after you silence a break alarm");
            q.setSound(null, null);
            q.enableVibration(false);
            nm.createNotificationChannel(q);
        }
        String id = breakChannelId(ctx);
        if (nm.getNotificationChannel(id) != null) return;
        NotificationChannel alarm = new NotificationChannel(id, "Break timer alarm", NotificationManager.IMPORTANCE_HIGH);
        alarm.setDescription("Goes off when a break timer ends");
        Uri sound = chosenSound(ctx);
        alarm.setSound(sound, sound == null ? null : new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
        alarm.enableVibration(true);
        alarm.setVibrationPattern(new long[]{0, 600, 250, 600, 250, 900});
        alarm.enableLights(true);
        alarm.setBypassDnd(true);
        alarm.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(alarm);
    }

    /** name of the current break alarm sound */
    @PluginMethod
    public void getAlarmSound(PluginCall call) {
        JSObject r = new JSObject();
        Uri u = chosenSound(getContext());
        r.put("name", soundName(u));
        call.resolve(r);
    }

    private String soundName(Uri u) {
        if (u == null) return "Silent (vibrate only)";
        try {
            android.media.Ringtone rt = RingtoneManager.getRingtone(getContext(), u);
            if (rt != null) return rt.getTitle(getContext());
        } catch (Exception ignored) {
        }
        return "Custom sound";
    }

    /** open Android's sound picker; the result becomes the break alarm sound */
    @PluginMethod
    public void pickAlarmSound(PluginCall call) {
        Intent i = new Intent(RingtoneManager.ACTION_RINGTONE_PICKER);
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALARM | RingtoneManager.TYPE_NOTIFICATION | RingtoneManager.TYPE_RINGTONE);
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, "Break timer alarm sound");
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, true);
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true);
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_DEFAULT_URI, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM));
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI, chosenSound(getContext()));
        startActivityForResult(call, i, "soundPicked");
    }

    @ActivityCallback
    private void soundPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject r = new JSObject();
        if (result.getResultCode() != android.app.Activity.RESULT_OK || result.getData() == null) {
            r.put("changed", false);
            r.put("name", soundName(chosenSound(getContext())));
            call.resolve(r);
            return;
        }
        Uri u = result.getData().getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI);
        android.content.Context ctx = getContext();
        android.content.SharedPreferences p = ctx.getSharedPreferences(SOUND_PREFS, android.content.Context.MODE_PRIVATE);
        String old = breakChannelId(ctx);
        String fresh = "break_alarm_" + System.currentTimeMillis();
        p.edit().putString("uri", u == null ? "" : u.toString()).putString("channel", fresh).apply();
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm != null) nm.deleteNotificationChannel(old);
        }
        ensureBreakChannel(ctx);
        r.put("changed", true);
        r.put("name", soundName(u));
        call.resolve(r);
    }

    /** {alerts: [{nid, at, title, body, ongoing, breakId}]}: (re)arm alarm-clock alarms */
    @PluginMethod
    public void setBreakAlarms(PluginCall call) {
        try {
            JSArray alerts = call.getArray("alerts", new JSArray());
            for (int i = 0; i < alerts.length(); i++) BreakAlarm.arm(getContext(), alerts.getJSONObject(i));
            call.resolve();
        } catch (Exception e) {
            call.reject("setBreakAlarms failed: " + e.getMessage());
        }
    }

    /** {breakId}: stop the ringing (user has seen the break prompt) */
    @PluginMethod
    public void silenceBreak(PluginCall call) {
        String id = call.getString("breakId");
        if (id != null) BreakAlarm.silence(getContext(), id);
        call.resolve();
    }

    /** {nids: number[]}: cancel alarms and remove their notifications */
    @PluginMethod
    public void cancelBreakAlarms(PluginCall call) {
        try {
            JSArray ids = call.getArray("nids", new JSArray());
            for (int i = 0; i < ids.length(); i++) BreakAlarm.cancel(getContext(), ids.getInt(i));
            call.resolve();
        } catch (Exception e) {
            call.reject("cancelBreakAlarms failed: " + e.getMessage());
        }
    }

    private void capture(Intent intent) {
        if (intent == null) return;
        String action = intent.getStringExtra(EXTRA_ACTION);
        if (action == null) return;
        JSObject o = new JSObject();
        o.put("action", action);
        String id = intent.getStringExtra(EXTRA_ACTIVITY);
        if (id != null) o.put("activityId", id);
        intent.removeExtra(EXTRA_ACTION);
        intent.removeExtra(EXTRA_ACTIVITY);
        pendingAction = o;
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        capture(intent);
        if (pendingAction != null) {
            notifyListeners("launchAction", pendingAction, true);
            pendingAction = null;
        }
    }

    @PluginMethod
    public void getLaunchAction(PluginCall call) {
        JSObject r = pendingAction != null ? pendingAction : new JSObject();
        pendingAction = null;
        call.resolve(r);
    }

    /** whether Android 16+ Live Updates (promoted notifications) are available and allowed */
    @PluginMethod
    public void promotionStatus(PluginCall call) {
        JSObject r = new JSObject();
        boolean supported = Build.VERSION.SDK_INT >= 36;
        r.put("supported", supported);
        boolean allowed = false;
        if (supported) {
            NotificationManager nm = getContext().getSystemService(NotificationManager.class);
            try {
                allowed = nm != null && nm.canPostPromotedNotifications();
            } catch (Throwable ignored) {
            }
        }
        r.put("allowed", allowed);
        call.resolve(r);
    }

    @PluginMethod
    public void openPromotionSettings(PluginCall call) {
        Intent i;
        if (Build.VERSION.SDK_INT >= 36) {
            i = new Intent(Settings.ACTION_APP_NOTIFICATION_PROMOTION_SETTINGS);
        } else {
            i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        }
        i.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
        } catch (Exception e) {
            Intent fallback = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            fallback.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(fallback);
        }
        call.resolve();
    }

    private PendingIntent activityIntent(int requestCode, String action, String activityId) {
        return activityIntent(getContext(), requestCode, action, activityId);
    }

    static PendingIntent activityIntent(android.content.Context ctx, int requestCode, String action, String activityId) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        i.setAction("questlog." + action + "." + (activityId == null ? "" : activityId));
        i.putExtra(EXTRA_ACTION, action);
        if (activityId != null) i.putExtra(EXTRA_ACTIVITY, activityId);
        return PendingIntent.getActivity(ctx, requestCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private Notification build(int nid, String id, String title, String text, long start, int color) {
        Bundle extras = new Bundle();
        extras.putBoolean(EXTRA_PROMOTED, true);
        return new NotificationCompat.Builder(getContext(), CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_quest)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setWhen(start)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setOngoing(true)
                .setAutoCancel(false)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setColor(color)
                .setColorized(false)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
                .setContentIntent(activityIntent(nid, "track", null))
                .addAction(0, "■ Stop", activityIntent(nid + RANGE, "stop", id))
                .addExtras(extras)
                .build();
    }

    @PluginMethod
    public void update(PluginCall call) {
        JSArray timers = call.getArray("timers", new JSArray());
        NotificationManagerCompat nmc = NotificationManagerCompat.from(getContext());
        Set<Integer> keep = new HashSet<>();
        List<Integer> ids = new ArrayList<>();
        List<Notification> notes = new ArrayList<>();
        try {
            for (JSONObject t : timers.<JSONObject>toList()) {
                String id = t.getString("id");
                int nid = BASE + Math.abs(id.hashCode() % RANGE);
                int color;
                try {
                    color = Color.parseColor(t.optString("color", "#8B5CF6"));
                } catch (Exception e) {
                    color = Color.parseColor("#8B5CF6");
                }
                keep.add(nid);
                ids.add(nid);
                notes.add(build(nid, id, t.getString("title"), t.optString("text", "Timer running"), t.getLong("start"), color));
            }
        } catch (Exception e) {
            call.reject("bad timers: " + e.getMessage());
            return;
        }

        // First timer is held by the foreground service (pinned, not swipeable); the rest are posted normally.
        boolean pinned = false;
        if (!notes.isEmpty()) {
            TimerService.keepIds = new HashSet<>(keep);
            TimerService.pending = notes.get(0);
            TimerService.pendingId = ids.get(0);
            try {
                ContextCompat.startForegroundService(getContext(), new Intent(getContext(), TimerService.class));
                serviceRunning = true;
                pinned = true;
            } catch (Exception e) {
                // e.g. background start restrictions: fall back to a plain ongoing notification
            }
        } else if (serviceRunning || TimerService.pending != null) {
            TimerService.pending = null;
            getContext().stopService(new Intent(getContext(), TimerService.class));
            serviceRunning = false;
        }
        for (int i = pinned ? 1 : 0; i < notes.size(); i++) {
            try {
                nmc.notify(ids.get(i), notes.get(i));
            } catch (SecurityException ignored) {
                // notification permission not granted
            }
        }

        // cancel any of our timer notifications that are no longer running (survives process death)
        NotificationManager nm = getContext().getSystemService(NotificationManager.class);
        if (nm != null) {
            for (StatusBarNotification sbn : nm.getActiveNotifications()) {
                int nid = sbn.getId();
                if (nid >= BASE && nid < BASE + RANGE && !keep.contains(nid)) nm.cancel(nid);
            }
        }
        call.resolve();
    }

    private static final int BREAK_BASE = 900000;
    private static final int BREAK_RANGE = 40000;

    static int countdownId(String breakId) {
        return BREAK_BASE + Math.abs(breakId.hashCode() % BREAK_RANGE);
    }

    static Notification countdown(android.content.Context ctx, String id, long endsAt, String title, String text) {
        int nid = countdownId(id);
        return new NotificationCompat.Builder(ctx, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_quest)
                .setContentTitle(title)
                .setContentText(text)
                .setWhen(endsAt)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setTimeoutAfter(Math.max(1000, endsAt - System.currentTimeMillis()))
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setColor(0xFFF59E0B)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setCategory(NotificationCompat.CATEGORY_PROGRESS)
                .setContentIntent(activityIntent(ctx, nid, "track", null))
                .addAction(0, "✕ Cancel", activityIntent(ctx, nid + BREAK_RANGE, "cancelbreak", id))
                .addAction(0, "+5 min", activityIntent(ctx, nid + 2 * BREAK_RANGE, "extendbreak", id))
                .build();
    }

    /** {breaks: [{id, endsAt, title, text}]}: silent countdown notification per running break timer, with Cancel / +5 min */
    @PluginMethod
    public void updateBreakCountdowns(PluginCall call) {
        JSArray list = call.getArray("breaks", new JSArray());
        NotificationManagerCompat nmc = NotificationManagerCompat.from(getContext());
        Set<Integer> keep = new HashSet<>();
        try {
            for (JSONObject b : list.<JSONObject>toList()) {
                String id = b.getString("id");
                int nid = countdownId(id);
                keep.add(nid);
                Notification n = countdown(getContext(), id, b.getLong("endsAt"), b.optString("title", "⏰ Good-thing timer"), b.optString("text", "Counting down"));
                try {
                    nmc.notify(nid, n);
                } catch (SecurityException ignored) {
                }
            }
        } catch (Exception e) {
            call.reject("bad breaks: " + e.getMessage());
            return;
        }
        NotificationManager nm = getContext().getSystemService(NotificationManager.class);
        if (nm != null) {
            for (StatusBarNotification sbn : nm.getActiveNotifications()) {
                int nid = sbn.getId();
                if (nid >= BREAK_BASE && nid < BREAK_BASE + BREAK_RANGE && !keep.contains(nid)) nm.cancel(nid);
            }
        }
        call.resolve();
    }
}
