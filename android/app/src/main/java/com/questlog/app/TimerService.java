package com.questlog.app;

import android.app.Notification;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

import androidx.core.app.ServiceCompat;

/**
 * Foreground service that exists only while an activity timer is running.
 * It keeps the timer notification pinned high in the shade and stops it being swiped away.
 * It does no background work.
 */
public class TimerService extends Service {
    static volatile Notification pending;
    static volatile int pendingId;
    /** ids of timer notifications that should still exist */
    static volatile java.util.Set<Integer> keepIds = new java.util.HashSet<>();
    private int currentId = -1;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification n = pending;
        if (n == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        int type = Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0;
        try {
            int id = pendingId;
            ServiceCompat.startForeground(this, id, n, type);
            if (currentId != -1 && currentId != id && !keepIds.contains(currentId)) {
                android.app.NotificationManager nm = getSystemService(android.app.NotificationManager.class);
                if (nm != null) nm.cancel(currentId);
            }
            currentId = id;
        } catch (Exception e) {
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
