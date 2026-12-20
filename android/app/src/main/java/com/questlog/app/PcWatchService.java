package com.questlog.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.SystemClock;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.security.SecureRandom;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * While the phone is on home Wi-Fi, listens for the Questlog PC helper so it can ask whether a break timer is
 * running and start one (pc-helper/Program.cs). Android lets an app keep listening with the screen off only as a
 * foreground service, which needs a notification: a silent one at the bottom of the shade.
 * Off Wi-Fi, or on someone else's, it stops and asks Android to wake it when the Wi-Fi changes.
 */
public class PcWatchService extends Service {
    static final int PORT = 48654;
    private static final String PREFS = "questlog_pc_watch";
    private static final String CHANNEL = "pc_link";
    private static final int NID = 860001;
    static final String ACTION_NET = "questlog.PC_NET", ACTION_START = "questlog.PC_START";

    private final ExecutorService work = Executors.newSingleThreadExecutor();
    private volatile ServerSocket server;
    private ConnectivityManager.NetworkCallback cb;
    private String lastSig = "";

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    // ---------------- called by the app ----------------

    static void link(Context ctx, String code, String host) {
        SharedPreferences p = prefs(ctx);
        if (code == null || code.isEmpty()) {
            p.edit().remove("code").remove("host").remove("home").remove("away").apply();
            unwatchWifi(ctx);
            ctx.stopService(new Intent(ctx, PcWatchService.class));
            return;
        }
        if (!code.equals(p.getString("code", ""))) p.edit().remove("home").apply();
        p.edit().putString("code", code).putString("host", host).remove("away").apply();
        if (PcNet.wifi(ctx) != null) start(ctx);
        else watchWifi(ctx, "");
    }

    static void setBreakState(Context ctx, int usual, long ends) {
        prefs(ctx).edit().putInt("usual", usual).putLong("ends", ends).apply();
    }

    static synchronized String takeBreaks(Context ctx) {
        String s = prefs(ctx).getString("pending", "[]");
        prefs(ctx).edit().remove("pending").apply();
        return s;
    }

    /** start from the app, a boot or a Wi-Fi change. Returns false if Android refused (not allowed from the background right now). */
    static boolean start(Context ctx) {
        try {
            ContextCompat.startForegroundService(ctx, new Intent(ctx, PcWatchService.class));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    // ---------------- waiting for Wi-Fi while stopped ----------------

    private static PendingIntent netIntent(Context ctx) {
        Intent i = new Intent(ctx, Receiver.class).setAction(ACTION_NET);
        // mutable: Android fills in which network it was
        return PendingIntent.getBroadcast(ctx, 4343, i, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0));
    }

    /** away: the router of a Wi-Fi without the PC, so it doesn't start again for the same one */
    static void watchWifi(Context ctx, String away) {
        prefs(ctx).edit().putString("away", away == null ? "" : away).apply();
        ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
        try {
            cm.unregisterNetworkCallback(netIntent(ctx));
        } catch (Exception ignored) {
        }
        try {
            cm.registerNetworkCallback(new NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(), netIntent(ctx));
        } catch (Exception ignored) {
        }
    }

    static void unwatchWifi(Context ctx) {
        try {
            ((ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE)).unregisterNetworkCallback(netIntent(ctx));
        } catch (Exception ignored) {
        }
    }

    /** Wi-Fi changed, a reboot, an app update, or the alarm below */
    public static class Receiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            SharedPreferences p = prefs(ctx);
            if (p.getString("code", "").isEmpty()) {
                unwatchWifi(ctx);
                return;
            }
            String a = intent.getAction();
            Network wifi = PcNet.wifi(ctx);
            if (wifi == null) {
                watchWifi(ctx, "");
                return;
            }
            if (ACTION_NET.equals(a)) {
                String gw = PcNet.gateway(ctx, wifi);
                if (gw != null && gw.equals(p.getString("away", null))) return; // still the Wi-Fi without the PC
            }
            if (start(ctx) || ACTION_START.equals(a)) return;
            // Android doesn't let an app start one of these just because the Wi-Fi changed; an exact alarm may
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            PendingIntent pi = PendingIntent.getBroadcast(ctx, 4344, new Intent(ctx, Receiver.class).setAction(ACTION_START), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            try {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 1000, pi);
            } catch (Exception ignored) {
            }
        }
    }

    // ---------------- the service ----------------

    @Override
    public void onCreate() {
        super.onCreate();
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null && nm.getNotificationChannel(CHANNEL) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "Linked to your PC", NotificationManager.IMPORTANCE_MIN);
                ch.setDescription("Silent. Shown while your PC can start break timers on this phone (on home Wi-Fi)");
                ch.setShowBadge(false);
                ch.setSound(null, null);
                ch.enableVibration(false);
                nm.createNotificationChannel(ch);
            }
        }
    }

    private Notification note() {
        return new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_quest)
                .setContentTitle("🖥️ Linked to your PC")
                .setContentText("Your PC can start a break timer here")
                .setOngoing(true)
                .setSilent(true)
                .setShowWhen(false)
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setColor(0xFF8B5CF6)
                .setContentIntent(TimerNotificationPlugin.activityIntent(this, NID, "track", null))
                .build();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            ServiceCompat.startForeground(this, NID, note(), Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0);
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (prefs(this).getString("code", "").isEmpty()) {
            stopSelf();
            return START_NOT_STICKY;
        }
        unwatchWifi(this);
        if (server == null) listen();
        if (cb == null) followWifi();
        Network n = PcNet.wifi(this);
        if (n == null) stopAndWait("");
        else hello(n, true);
        return START_STICKY;
    }

    private void listen() {
        try {
            ServerSocket s = new ServerSocket();
            s.setReuseAddress(true);
            s.bind(new InetSocketAddress(PORT));
            server = s;
        } catch (Exception e) {
            return;
        }
        Thread t = new Thread(() -> {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            while (server != null && !server.isClosed()) {
                try (Socket c = server.accept()) {
                    // keep the phone awake for the few round trips of one request
                    PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "questlog:pc");
                    wl.acquire(10_000);
                    try {
                        c.setSoTimeout(5000);
                        String code = prefs(this).getString("code", "");
                        if (!code.isEmpty()) PcClient.serve(c.getInputStream(), c.getOutputStream(), code, this::answer);
                    } finally {
                        wl.release();
                    }
                } catch (Exception ignored) {
                    if (server != null && server.isClosed()) break;
                }
            }
        }, "pc-watch");
        t.setDaemon(true);
        t.start();
    }

    private void followWifi() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        cb = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onLinkPropertiesChanged(Network n, LinkProperties lp) {
                hello(n, false); // joined, or got a new address the PC should know about
            }

            @Override
            public void onLost(Network n) {
                work.execute(() -> {
                    SystemClock.sleep(3000); // switching between two Wi-Fis
                    if (PcNet.wifi(PcWatchService.this) == null) stopAndWait("");
                });
            }
        };
        try {
            cm.registerNetworkCallback(new NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(), cb);
        } catch (Exception ignored) {
            cb = null;
        }
    }

    /** tell the PC where this phone is. If it isn't there and this isn't the Wi-Fi it was found on before, stop until the next Wi-Fi. */
    private void hello(Network n, boolean force) {
        String gw = PcNet.gateway(this, n);
        LinkProperties lp = ((ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE)).getLinkProperties(n);
        String sig = gw + " " + (lp == null ? "" : lp.getLinkAddresses().toString());
        if (!force && sig.equals(lastSig)) return;
        lastSig = sig;
        work.execute(() -> {
            SharedPreferences p = prefs(this);
            String code = p.getString("code", "");
            if (code.isEmpty()) return;
            try {
                PcNet.Result r = PcNet.fetch(this, code, p.getString("host", ""), System.currentTimeMillis());
                p.edit().putString("host", r.host).putString("home", gw == null ? "" : gw).apply();
            } catch (Exception e) {
                String home = p.getString("home", null);
                if (home != null && !home.isEmpty() && gw != null && !gw.equals(home)) stopAndWait(gw);
            }
        });
    }

    private void stopAndWait(String away) {
        watchWifi(this, away);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        ServerSocket s = server;
        server = null;
        try {
            if (s != null) s.close();
        } catch (Exception ignored) {
        }
        if (cb != null) {
            try {
                ((ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE)).unregisterNetworkCallback(cb);
            } catch (Exception ignored) {
            }
            cb = null;
        }
        work.shutdownNow();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // ---------------- what the PC can ask ----------------

    private String answer(String cmd) throws Exception {
        SharedPreferences p = prefs(this);
        JSONObject r = new JSONObject();
        if (cmd.startsWith("break:")) {
            int min = Integer.parseInt(cmd.substring(6));
            if (min < 1 || min > 240) throw new IllegalArgumentException("bad length");
            r.put("started", startBreak(this, min));
        } else if (!cmd.equals("status")) {
            throw new IllegalArgumentException("unknown");
        }
        r.put("usual", p.getInt("usual", 15));
        r.put("ends", p.getLong("ends", 0));
        return r.toString();
    }

    /** the same break timer the app starts: alarm, two reminders and a countdown. The app adopts it next time it's open. */
    static synchronized String startBreak(Context ctx, int min) throws Exception {
        long now = System.currentTimeMillis(), ends = now + min * 60_000L;
        byte[] b = new byte[6];
        new SecureRandom().nextBytes(b);
        StringBuilder id = new StringBuilder("pc");
        for (byte x : b) id.append(Integer.toString((x & 0xff) % 36, 36));
        String bid = id.toString();
        // same as breakAlerts() in src/native.ts, so the app replaces them rather than adding more
        String[][] alerts = {
                {"nbreak-main-", "0", "⏰ Time’s up! Do a deed", "Tap to log your deed for XP", "1"},
                {"nbreak-nag1-", "2", "⏰ Still waiting on your deed!", "Do a deed, then log it", "0"},
                {"nbreak-nag2-", "5", "⏰ Break timer went off 5 min ago", "Log a deed or snooze it", "0"},
        };
        for (String[] a : alerts) {
            JSONObject o = new JSONObject();
            o.put("nid", hashId(a[0] + bid));
            o.put("at", ends + Long.parseLong(a[1]) * 60_000L);
            o.put("title", a[2]);
            o.put("body", a[3]);
            o.put("ongoing", false);
            o.put("insistent", a[4].equals("1"));
            o.put("breakId", bid);
            BreakAlarm.arm(ctx, o);
        }
        try {
            NotificationManagerCompat.from(ctx).notify(TimerNotificationPlugin.countdownId(bid), TimerNotificationPlugin.countdown(ctx, bid, ends, "⏰ Break timer · " + min + "m", "Started from your PC · then do a deed"));
        } catch (SecurityException ignored) {
        }
        SharedPreferences p = prefs(ctx);
        JSONArray pending = new JSONArray(p.getString("pending", "[]"));
        JSONObject o = new JSONObject();
        o.put("id", bid);
        o.put("startedAt", now);
        o.put("endsAt", ends);
        o.put("min", min);
        pending.put(o);
        p.edit().putString("pending", pending.toString()).putInt("usual", min).putLong("ends", Math.max(ends, p.getLong("ends", 0))).apply();
        PcLinkPlugin app = PcLinkPlugin.live;
        if (app != null) app.breakStarted();
        return bid;
    }

    /** hashId() in src/time.ts */
    static int hashId(String s) {
        int h = 0;
        for (int i = 0; i < s.length(); i++) h = 31 * h + s.charAt(i);
        return (int) (Math.abs((long) h) % 1_000_000_000L + 1);
    }
}
