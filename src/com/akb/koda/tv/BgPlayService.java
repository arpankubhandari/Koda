package com.akb.koda.tv;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.IBinder;

public class BgPlayService extends Service {
    private static final String CHANNEL_ID = "mtv_playback";
    private static final int NOTIF_ID = 101;

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID, "Background Playback", NotificationManager.IMPORTANCE_LOW);
        ch.setShowBadge(false);
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) nm.createNotificationChannel(ch);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Intent open = new Intent(this, MusicTvActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        int nameId = getResources().getIdentifier("app_name", "string", getPackageName());
        String title = nameId != 0 ? getString(nameId) : "Koda";

        Notification n = new Notification.Builder(this, CHANNEL_ID)
                .setContentTitle(title)
                .setContentText("Playing in background")
                .setSmallIcon(android.R.drawable.ic_media_play)
                .setContentIntent(pi)
                .setOngoing(true)
                .build();

        boolean typed = false;
        if (android.os.Build.VERSION.SDK_INT >= 29) {
            try {   // startForeground(id, n, type) exists from Android 10; 2 = FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                Service.class.getMethod("startForeground", int.class, Notification.class, int.class).invoke(this, NOTIF_ID, n, 2);
                typed = true;
            } catch (ReflectiveOperationException ignored) { }
        }
        if (!typed) startForeground(NOTIF_ID, n);
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        stopForeground(true);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
