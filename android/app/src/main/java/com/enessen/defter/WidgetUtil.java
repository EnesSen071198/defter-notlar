package com.enessen.defter;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

/** Widget düğmeleri uygulamayı belirli bir adresle açar. */
final class WidgetUtil {
    static final String BASE = "https://enessen071198.github.io/defter-notlar/";
    private WidgetUtil() { }

    static PendingIntent open(Context c, String query, int code) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(BASE + query));
        i.setClassName(c, "com.enessen.defter.Launcher");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(c, code, i, flags);
    }
}
