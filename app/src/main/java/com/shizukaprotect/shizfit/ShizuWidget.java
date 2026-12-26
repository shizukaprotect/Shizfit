// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.Locale;

/** Ana ekranda günün çalışmasını ve 100 günlük ilerlemeyi gösterir; dokununca uygulamayı açar. */
public class ShizuWidget extends AppWidgetProvider {
    static final int[] SHIZU = {R.drawable.shizu_0, R.drawable.shizu_1, R.drawable.shizu_2, R.drawable.shizu_3};

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        yenile(c);
    }

    /** Veri Alarm'daki planla aynıdır: "dakikalar|gün no|temalar|son tamamlanan tarih|kıyafet". */
    static void yenile(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        ComponentName ad = new ComponentName(c, ShizuWidget.class);
        if (m == null || m.getAppWidgetIds(ad).length == 0) return;
        String[] p = Alarm.plan(c).split("\\|", -1);
        String baslik = "Shizfit";
        String metin = Dil.sec(c, "Başlamak için dokun", "Tap to start");
        int gun = 0;
        int giysi = 0;
        if (p.length >= 4) {
            gun = Integer.parseInt(p[1]) - 1;
            if (p.length > 4) giysi = Math.max(0, Math.min(3, Integer.parseInt(p[4])));
            int g = (Calendar.getInstance().get(Calendar.DAY_OF_WEEK) + 5) % 7;
            int dk = Integer.parseInt(p[0].split(";")[g]);
            boolean tamam = Alarm.tarih(System.currentTimeMillis()).equals(p[3]);
            if (gun >= 100) {
                baslik = Dil.sec(c, "Makine oldun", "You're a machine");
                metin = Dil.sec(c, "100 günün hepsi tamam", "All 100 days done");
            } else if (tamam) {
                baslik = Dil.sec(c, "Bugün tamam", "Done today");
                metin = Dil.sec(c, "Sırada gün ", "Next: day ") + p[1];
            } else if (dk < 0) {
                baslik = Dil.sec(c, "Boş gün", "Rest day");
                metin = Dil.sec(c, "Sırada gün ", "Next: day ") + p[1];
            } else {
                baslik = Dil.sec(c, "Gün ", "Day ") + p[1] + " · " + String.format(Locale.US, "%02d:%02d", dk / 60, dk % 60);
                metin = p[2].split(";")[g];
            }
        }
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setTextViewText(R.id.widget_baslik, baslik);
        v.setTextViewText(R.id.widget_metin, metin);
        v.setTextViewText(R.id.widget_sayi, gun + " / 100");
        v.setProgressBar(R.id.widget_cubuk, 100, Math.min(100, gun), false);
        v.setViewVisibility(R.id.widget_alt, p.length >= 4 ? View.VISIBLE : View.GONE);
        v.setImageViewResource(R.id.widget_shizu, SHIZU[giysi]);
        v.setOnClickPendingIntent(R.id.widget, PendingIntent.getActivity(c, 4, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE));
        m.updateAppWidget(ad, v);
    }
}
