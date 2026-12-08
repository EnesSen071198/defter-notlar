package com.enessen.defter;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

/** Belirli bir notu ya da listeyi ana ekranda gösteren widget. İçerik uygulamadan BridgeActivity ile gelir. */
public class NoteWidget extends AppWidgetProvider {
    static final String ACTION_PINNED = "com.enessen.defter.NOTE_PINNED";
    private static final String BASE = "https://enessen071198.github.io/defter-notlar/";

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("notla_widgets", Context.MODE_PRIVATE); }

    @Override
    public void onReceive(Context c, Intent i) {
        if (ACTION_PINNED.equals(i.getAction())) {
            int wid = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, -1);
            String note = i.getStringExtra("note");
            if (wid != -1 && note != null) {
                prefs(c).edit().putString("w_" + wid, note).apply();
                draw(c, AppWidgetManager.getInstance(c), wid);
            }
            return;
        }
        super.onReceive(c, i);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        SharedPreferences p = prefs(c);
        for (int wid : ids) {
            if (p.getString("w_" + wid, null) == null && p.getString("pending", null) != null) {
                p.edit().putString("w_" + wid, p.getString("pending", null)).remove("pending").apply();
            }
            draw(c, m, wid);
        }
    }

    @Override
    public void onDeleted(Context c, int[] ids) {
        SharedPreferences.Editor e = prefs(c).edit();
        for (int wid : ids) e.remove("w_" + wid);
        e.apply();
    }

    static void refresh(Context c, String note) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        SharedPreferences p = prefs(c);
        for (int wid : m.getAppWidgetIds(new ComponentName(c, NoteWidget.class))) {
            if (note.equals(p.getString("w_" + wid, null))) draw(c, m, wid);
        }
    }

    static void draw(Context c, AppWidgetManager m, int wid) {
        SharedPreferences p = prefs(c);
        String note = p.getString("w_" + wid, null);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.note_widget);
        String url = BASE;
        if (note != null) {
            String t = p.getString("t_" + note, ""), b = p.getString("b_" + note, ""), col = p.getString("c_" + note, "#ffffff");
            v.setTextViewText(R.id.nw_title, t.isEmpty() ? "Başlıksız not" : t);
            v.setTextViewText(R.id.nw_body, b);
            try { v.setInt(R.id.nw_bg, "setColorFilter", Color.parseColor(col)); } catch (Exception ignored) { }
            url = BASE + "?note=" + Uri.encode(note);
        }
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        i.setClassName(c, "com.google.androidbrowserhelper.trusted.LauncherActivity");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        v.setOnClickPendingIntent(R.id.nw_root, PendingIntent.getActivity(c, 1000 + wid, i, flags));
        m.updateAppWidget(wid, v);
    }
}
