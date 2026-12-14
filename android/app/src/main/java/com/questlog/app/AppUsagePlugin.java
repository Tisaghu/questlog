package com.questlog.app;

import android.Manifest;
import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.os.Process;
import android.provider.Settings;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Reads foreground time of chosen apps from Android's UsageStatsManager
 * (needs the user to grant "Usage access" in system settings).
 */
@CapacitorPlugin(name = "AppUsage")
public class AppUsagePlugin extends Plugin {
    // UsageEvents.Event types (numeric so older API levels compile cleanly)
    private static final int RESUMED = 1;
    private static final int PAUSED = 2;
    private static final int SCREEN_INTERACTIVE = 15;
    private static final int SCREEN_NON_INTERACTIVE = 16;
    private static final int KEYGUARD_HIDDEN = 18;
    private static final int KEYGUARD_SHOWN = 17;
    private static final int STOPPED = 23;
    private static final int DEVICE_SHUTDOWN = 26;

    private boolean granted() {
        Context ctx = getContext();
        AppOpsManager ops = (AppOpsManager) ctx.getSystemService(Context.APP_OPS_SERVICE);
        if (ops == null) return false;
        int mode = Build.VERSION.SDK_INT >= 29
                ? ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.getPackageName())
                : ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.getPackageName());
        if (mode == AppOpsManager.MODE_DEFAULT) {
            return ctx.checkCallingOrSelfPermission(Manifest.permission.PACKAGE_USAGE_STATS) == PackageManager.PERMISSION_GRANTED;
        }
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    @PluginMethod
    public void hasAccess(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", granted());
        call.resolve(r);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
        i.setData(Uri.parse("package:" + getContext().getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
        } catch (Exception e) {
            Intent j = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            j.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(j);
        }
        call.resolve();
    }

    private static String iconBase64(Drawable d) {
        try {
            int size = 72;
            Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(bmp);
            d.setBounds(0, 0, size, size);
            d.draw(c);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.PNG, 100, out);
            return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) {
            return null;
        }
    }

    /** launchable apps installed on the phone: [{pkg, label, icon}] */
    @PluginMethod
    public void listApps(PluginCall call) {
        new Thread(() -> {
            try {
                PackageManager pm = getContext().getPackageManager();
                Intent main = new Intent(Intent.ACTION_MAIN);
                main.addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> ris = pm.queryIntentActivities(main, 0);
                Set<String> seen = new HashSet<>();
                List<JSObject> apps = new ArrayList<>();
                String self = getContext().getPackageName();
                for (ResolveInfo ri : ris) {
                    String pkg = ri.activityInfo.packageName;
                    if (pkg.equals(self) || !seen.add(pkg)) continue;
                    JSObject o = new JSObject();
                    o.put("pkg", pkg);
                    o.put("label", String.valueOf(ri.loadLabel(pm)));
                    String icon = iconBase64(ri.loadIcon(pm));
                    if (icon != null) o.put("icon", icon);
                    apps.add(o);
                }
                apps.sort((a, b) -> a.getString("label", "").compareToIgnoreCase(b.getString("label", "")));
                JSArray arr = new JSArray();
                for (JSObject o : apps) arr.put(o);
                JSObject r = new JSObject();
                r.put("apps", arr);
                call.resolve(r);
            } catch (Exception e) {
                call.reject("listApps failed: " + e.getMessage());
            }
        }).start();
    }

    /**
     * Foreground sessions for the given packages in [from, to]:
     * {sessions: [{pkg, start, end, ongoing}]}. A session still open at `to` is returned with ongoing=true.
     */
    @PluginMethod
    public void getSessions(PluginCall call) {
        if (!granted()) {
            call.reject("no usage access");
            return;
        }
        JSArray pkgs = call.getArray("packages", new JSArray());
        // timestamps arrive as Long (too big for Integer), so read them as numbers of any kind
        long now = System.currentTimeMillis();
        long from = num(call, "from", now - 86_400_000L);
        long to = num(call, "to", now);
        new Thread(() -> {
            try {
                Set<String> want = new HashSet<>();
                for (Object p : pkgs.toList()) want.add(String.valueOf(p));
                UsageStatsManager usm = (UsageStatsManager) getContext().getSystemService(Context.USAGE_STATS_SERVICE);
                UsageEvents events = usm.queryEvents(from, to);
                Map<String, Long> open = new HashMap<>();
                JSArray out = new JSArray();
                UsageEvents.Event e = new UsageEvents.Event();
                while (events.hasNextEvent()) {
                    events.getNextEvent(e);
                    int type = e.getEventType();
                    long ts = e.getTimeStamp();
                    if (type == SCREEN_NON_INTERACTIVE || type == KEYGUARD_SHOWN || type == DEVICE_SHUTDOWN) {
                        for (Map.Entry<String, Long> en : open.entrySet()) add(out, en.getKey(), en.getValue(), ts, false);
                        open.clear();
                        continue;
                    }
                    String pkg = e.getPackageName();
                    if (pkg == null || !want.contains(pkg)) continue;
                    if (type == RESUMED) {
                        if (!open.containsKey(pkg)) open.put(pkg, ts);
                    } else if (type == PAUSED || type == STOPPED) {
                        Long s = open.remove(pkg);
                        if (s != null) add(out, pkg, s, ts, false);
                    }
                }
                for (Map.Entry<String, Long> en : open.entrySet()) add(out, en.getKey(), en.getValue(), to, true);
                JSObject r = new JSObject();
                r.put("sessions", out);
                call.resolve(r);
            } catch (Exception ex) {
                call.reject("getSessions failed: " + ex.getMessage());
            }
        }).start();
    }

    /**
     * Screen on/off times in [from, to], for working out sleep: {events: [{on, at}]}.
     * Interactive = the screen is on and in use (lock-screen glances included; short ones are filtered in JS).
     */
    @PluginMethod
    public void getScreenEvents(PluginCall call) {
        if (!granted()) {
            call.reject("no usage access");
            return;
        }
        long now = System.currentTimeMillis();
        long from = num(call, "from", now - 86_400_000L);
        long to = num(call, "to", now);
        new Thread(() -> {
            try {
                UsageStatsManager usm = (UsageStatsManager) getContext().getSystemService(Context.USAGE_STATS_SERVICE);
                UsageEvents events = usm.queryEvents(from, to);
                JSArray out = new JSArray();
                UsageEvents.Event e = new UsageEvents.Event();
                while (events.hasNextEvent()) {
                    events.getNextEvent(e);
                    int type = e.getEventType();
                    Boolean on = null;
                    if (type == SCREEN_INTERACTIVE || type == KEYGUARD_HIDDEN) on = true;
                    else if (type == SCREEN_NON_INTERACTIVE || type == DEVICE_SHUTDOWN) on = false;
                    if (on == null) continue;
                    JSObject o = new JSObject();
                    o.put("on", on);
                    o.put("at", e.getTimeStamp());
                    out.put(o);
                }
                JSObject r = new JSObject();
                r.put("events", out);
                call.resolve(r);
            } catch (Exception ex) {
                call.reject("getScreenEvents failed: " + ex.getMessage());
            }
        }).start();
    }

    /** save nudge settings + watched apps for the background UsageWatcher, and (re)start or stop it */
    @PluginMethod
    public void configureWatcher(PluginCall call) {
        UsageWatcher.configure(getContext(), call.getData().toString());
        call.resolve();
    }

    private static long num(PluginCall call, String key, long def) {
        Object v = call.getData().opt(key);
        return v instanceof Number ? ((Number) v).longValue() : def;
    }

    private static void add(JSArray out, String pkg, long start, long end, boolean ongoing) {
        if (end <= start) return;
        JSObject o = new JSObject();
        o.put("pkg", pkg);
        o.put("start", start);
        o.put("end", end);
        o.put("ongoing", ongoing);
        out.put(o);
    }
}
