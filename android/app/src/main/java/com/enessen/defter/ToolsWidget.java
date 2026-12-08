package com.enessen.defter;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

/** 3x2 araç widget'ı: yazı, liste, çizim, sesle yaz, fotoğraftan yazı, şablon. */
public class ToolsWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.tools_widget);
            v.setOnClickPendingIntent(R.id.t_text, WidgetUtil.open(c, "?new=text", 11));
            v.setOnClickPendingIntent(R.id.t_check, WidgetUtil.open(c, "?new=check", 12));
            v.setOnClickPendingIntent(R.id.t_draw, WidgetUtil.open(c, "?new=draw", 13));
            v.setOnClickPendingIntent(R.id.t_dict, WidgetUtil.open(c, "?new=dict", 14));
            v.setOnClickPendingIntent(R.id.t_ocr, WidgetUtil.open(c, "?new=ocr", 15));
            v.setOnClickPendingIntent(R.id.t_tpl, WidgetUtil.open(c, "?new=tpl", 16));
            m.updateAppWidget(id, v);
        }
    }
}
