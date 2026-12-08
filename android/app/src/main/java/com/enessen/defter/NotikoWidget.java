package com.enessen.defter;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

/** Ana ekran widget'ı: Sesle not, Yeni liste, Yeni not. Her düğme uygulamayı ?new=... adresiyle açar. */
public class NotikoWidget extends AppWidgetProvider {
    private static final String BASE = "https://enessen071198.github.io/defter-notlar/?new=";

    private static PendingIntent open(Context c, String what, int code) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(BASE + what));
        i.setClassName(c, "com.google.androidbrowserhelper.trusted.LauncherActivity");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(c, code, i, flags);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
            v.setOnClickPendingIntent(R.id.w_dict, open(c, "dict", 1));
            v.setOnClickPendingIntent(R.id.w_list, open(c, "check", 2));
            v.setOnClickPendingIntent(R.id.w_note, open(c, "text", 3));
            m.updateAppWidget(id, v);
        }
    }
}
