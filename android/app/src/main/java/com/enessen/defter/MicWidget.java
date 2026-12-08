package com.enessen.defter;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

/** 1x1 widget: tek dokunuşla sesle not. */
public class MicWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.mic_widget);
            v.setOnClickPendingIntent(R.id.m_root, WidgetUtil.open(c, "?new=dict", 31));
            m.updateAppWidget(id, v);
        }
    }
}
