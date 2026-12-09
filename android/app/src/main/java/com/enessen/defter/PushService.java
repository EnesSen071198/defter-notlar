package com.enessen.defter;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/** Sunucudan gelen bildirimleri Notova adıyla gösterir (uygulama kapalıyken de). */
public class PushService extends FirebaseMessagingService {
    static final String CH = "notova";

    @Override
    public void onNewToken(String token) {
        Launcher.saveToken(this, token);
    }

    @Override
    public void onMessageReceived(RemoteMessage m) {
        Map<String, String> d = m.getData();
        String title = d.get("title");
        if (title == null && m.getNotification() != null) title = m.getNotification().getTitle();
        if (title == null) return;
        String body = d.get("body") != null ? d.get("body") : "";
        String tag = d.get("tag") != null ? d.get("tag") : String.valueOf(System.currentTimeMillis());
        String url = d.get("url") != null ? d.get("url") : "./";

        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "Notova", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Görevler, ortak notlar ve hatırlatıcılar");
            nm.createNotificationChannel(ch);
        }

        Uri target = Uri.parse(WidgetUtil.BASE).buildUpon().build();
        try { target = Uri.parse(new java.net.URI(WidgetUtil.BASE).resolve(url).toString()); } catch (Exception ignored) { }
        Intent i = new Intent(Intent.ACTION_VIEW, target);
        i.setClassName(this, "com.enessen.defter.Launcher");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getActivity(this, tag.hashCode(), i, flags);

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CH)
                .setSmallIcon(R.drawable.ic_notif)
                .setColor(0xFF7C6CF0)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(pi);
        try { NotificationManagerCompat.from(this).notify(tag, 1, b.build()); } catch (SecurityException ignored) { }
    }
}
