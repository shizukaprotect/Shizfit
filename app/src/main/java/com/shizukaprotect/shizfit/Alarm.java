// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** plan: "480;-1;...|gün no|tema;tema;...|son tamamlanan tarih" (Pazartesi'den başlar) */
class Alarm {
    static String plan(Context c) {
        return c.getSharedPreferences("shizfit", Context.MODE_PRIVATE).getString("plan", "");
    }

    static String tarih(long t) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(t));
    }

    /** Bir sonraki hatırlatma anı; yoksa -1. */
    static long sonraki(String plan, long simdi) {
        String[] p = plan.split("\\|", -1);
        if (p.length < 4) return -1L;
        String[] saat = p[0].split(";");
        for (int i = 0; i < 9; i++) {
            Calendar c = Calendar.getInstance();
            c.setTimeInMillis(simdi);
            c.add(Calendar.DAY_OF_YEAR, i);
            int dk = Integer.parseInt(saat[(c.get(Calendar.DAY_OF_WEEK) + 5) % 7]);
            if (dk < 0) continue;
            c.set(Calendar.HOUR_OF_DAY, dk / 60);
            c.set(Calendar.MINUTE, dk % 60);
            c.set(Calendar.SECOND, 0);
            c.set(Calendar.MILLISECOND, 0);
            long t = c.getTimeInMillis();
            if (t > simdi && !tarih(t).equals(p[3])) return t;
        }
        return -1L;
    }

    static void kur(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(c, Hatirlatici.class);
        i.setAction("com.shizukaprotect.shizfit.HATIRLAT");
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        long t = sonraki(plan(c), System.currentTimeMillis());
        if (t < 0L) return;
        if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi);
        } else {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi);
        }
    }

    static void bugun(Context c) {
        String[] p = plan(c).split("\\|", -1);
        long simdi = System.currentTimeMillis();
        if (p.length < 4 || tarih(simdi).equals(p[3])) return;
        String[] tema = p[2].split(";");
        int g = (Calendar.getInstance().get(Calendar.DAY_OF_WEEK) + 5) % 7;
        goster(c, Dil.sec(c, "Gün ", "Day ") + p[1] + " · " + tema[g], Dil.sec(c, "Dambelleri hazırla, Shizu seni bekliyor.", "Grab your dumbbells, Shizu is waiting."));
    }

    static void goster(Context c, String baslik, String metin) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        nm.createNotificationChannel(new NotificationChannel("hatirlatma", Dil.sec(c, "Günlük hatırlatma", "Daily reminder"), NotificationManager.IMPORTANCE_HIGH));
        PendingIntent pi = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(c, "hatirlatma");
        b.setSmallIcon(R.drawable.ic_stat);
        b.setColor(0xFF8F82FF);
        b.setContentTitle(baslik);
        b.setContentText(metin);
        b.setContentIntent(pi);
        b.setAutoCancel(true);
        nm.notify(1, b.build());
    }
}
