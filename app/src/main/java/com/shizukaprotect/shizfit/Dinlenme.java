// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;

/** Ekran kapalıyken ya da başka uygulamadayken dinlenme bitince telefonu titretir. */
public class Dinlenme extends BroadcastReceiver {
    static final int NO = 3;
    static final long[] DESEN = {0, 350, 150, 350, 150, 600};

    static PendingIntent is(Context c, String metin) {
        Intent i = new Intent(c, Dinlenme.class);
        i.putExtra("metin", metin);
        return PendingIntent.getBroadcast(c, NO, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** an: dinlenmenin biteceği zaman. */
    static void kur(Context c, long an, String metin) {
        if (an <= System.currentTimeMillis()) return;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent ac = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, an, is(c, metin));
        } else {
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(an, ac), is(c, metin));
        }
    }

    /** Uygulamaya dönünce bekleyen uyarı ve bildirim kalkar. */
    static void iptal(Context c) {
        ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(is(c, ""));
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(NO);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        AudioAttributes alarm = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build();
        ((Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE)).vibrate(VibrationEffect.createWaveform(DESEN, -1), alarm);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel k = new NotificationChannel("dinlenme", Dil.sec(c, "Dinlenme bitti", "Rest is over"), NotificationManager.IMPORTANCE_HIGH);
        k.setSound(null, null); // titreşimi yukarıda biz veriyoruz
        k.enableVibration(false);
        k.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(k);
        PendingIntent pi = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        nm.notify(NO, new Notification.Builder(c, "dinlenme")
            .setSmallIcon(R.drawable.ic_stat)
            .setColor(0xFF8F82FF)
            .setContentTitle(Dil.sec(c, "Dinlenme bitti", "Rest is over"))
            .setContentText(i.getStringExtra("metin"))
            .setCategory(Notification.CATEGORY_ALARM)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setContentIntent(pi)
            .setAutoCancel(true)
            .setTimeoutAfter(120000)
            .build());
    }
}
