package com.enessen.defter;

import android.app.Activity;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.widget.Toast;

/** Web uygulamasından gelen notla://widget?a=pin|up&id=&t=&b=&c= bağlantısını karşılar. Görünmez, hemen kapanır. */
public class BridgeActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            Uri u = getIntent().getData();
            String id = u == null ? null : u.getQueryParameter("id");
            if (id != null) {
                SharedPreferences p = NoteWidget.prefs(this);
                p.edit().putString("t_" + id, nz(u.getQueryParameter("t")))
                        .putString("b_" + id, nz(u.getQueryParameter("b")))
                        .putString("c_" + id, nz(u.getQueryParameter("c"))).apply();
                if ("pin".equals(u.getQueryParameter("a"))) pin(id);
                NoteWidget.refresh(this, id);
            }
        } catch (Exception ignored) { }
        finish();
    }

    private void pin(String id) {
        AppWidgetManager m = AppWidgetManager.getInstance(this);
        if (Build.VERSION.SDK_INT >= 26 && m.isRequestPinAppWidgetSupported()) {
            Intent cb = new Intent(this, NoteWidget.class).setAction(NoteWidget.ACTION_PINNED).putExtra("note", id);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent pi = PendingIntent.getBroadcast(this, id.hashCode(), cb, flags);
            if (m.requestPinAppWidget(new ComponentName(this, NoteWidget.class), null, pi)) return;
        }
        NoteWidget.prefs(this).edit().putString("pending", id).apply();
        Toast.makeText(this, R.string.nw_hint, Toast.LENGTH_LONG).show();
    }

    private static String nz(String s) { return s == null ? "" : s; }
}
