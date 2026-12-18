package com.questlog.app;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Rect;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.view.PixelCopy;
import android.view.View;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;

/** Screenshot of the app's own window + basic device info, for in-app bug reports. */
@CapacitorPlugin(name = "Feedback")
public class FeedbackPlugin extends Plugin {

    /** JPEG of what's on screen right now, scaled to at most 720px wide, as base64 */
    @PluginMethod
    public void screenshot(PluginCall call) {
        Activity act = getActivity();
        View root = act.getWindow().getDecorView();
        // just the app's own area, without the status and navigation bar strips
        View wv = getBridge().getWebView();
        int[] loc = new int[2];
        wv.getLocationInWindow(loc);
        Rect src = new Rect(loc[0], loc[1], loc[0] + wv.getWidth(), loc[1] + wv.getHeight());
        int w = wv.getWidth(), h = wv.getHeight();
        if (w <= 0 || h <= 0) {
            call.reject("no window");
            return;
        }
        Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        if (Build.VERSION.SDK_INT >= 26) {
            HandlerThread t = new HandlerThread("shot");
            t.start();
            PixelCopy.request(act.getWindow(), src, bmp, (result) -> {
                t.quitSafely();
                if (result == PixelCopy.SUCCESS) finish(call, bmp);
                else call.reject("copy failed " + result);
            }, new Handler(t.getLooper()));
        } else {
            act.runOnUiThread(() -> {
                wv.draw(new Canvas(bmp));
                finish(call, bmp);
            });
        }
    }

    private void finish(PluginCall call, Bitmap bmp) {
        try {
            int max = 720;
            Bitmap out = bmp;
            if (bmp.getWidth() > max) {
                out = Bitmap.createScaledBitmap(bmp, max, Math.round(bmp.getHeight() * (max / (float) bmp.getWidth())), true);
            }
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            out.compress(Bitmap.CompressFormat.JPEG, 82, buf);
            JSObject r = new JSObject();
            r.put("base64", Base64.encodeToString(buf.toByteArray(), Base64.NO_WRAP));
            r.put("width", out.getWidth());
            r.put("height", out.getHeight());
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void deviceInfo(PluginCall call) {
        DisplayMetrics dm = getContext().getResources().getDisplayMetrics();
        JSObject r = new JSObject();
        r.put("manufacturer", Build.MANUFACTURER);
        r.put("model", Build.MODEL);
        r.put("device", Build.DEVICE);
        r.put("android", Build.VERSION.RELEASE);
        r.put("sdk", Build.VERSION.SDK_INT);
        r.put("screen", dm.widthPixels + "x" + dm.heightPixels + " @" + dm.density + "x");
        try {
            r.put("versionCode", getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0).versionCode);
        } catch (Exception ignored) {
        }
        call.resolve(r);
    }
}
