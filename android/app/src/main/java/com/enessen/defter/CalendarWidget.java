package com.enessen.defter;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** 2x2 takvim widget'ı: bugünün tarihi; dokununca takvim, düğmeyle bugüne görev ekleme. */
public class CalendarWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        Locale tr = new Locale("tr", "TR");
        Date now = new Date();
        String wd = new SimpleDateFormat("EEEE", tr).format(now);
        String day = new SimpleDateFormat("d", tr).format(now);
        String mon = new SimpleDateFormat("MMMM", tr).format(now);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.cal_widget);
            v.setTextViewText(R.id.c_wd, wd);
            v.setTextViewText(R.id.c_day, day);
            v.setTextViewText(R.id.c_mon, mon);
            v.setOnClickPendingIntent(R.id.c_root, WidgetUtil.open(c, "?view=cal", 21));
            v.setOnClickPendingIntent(R.id.c_add, WidgetUtil.open(c, "?new=day", 22));
            m.updateAppWidget(id, v);
        }
    }
}
