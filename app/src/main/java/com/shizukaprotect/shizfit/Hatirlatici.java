// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarm çalınca bildirimi gösterir; telefon açılınca veya saat değişince alarmı yeniden kurar. */
public class Hatirlatici extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if ("com.shizukaprotect.shizfit.HATIRLAT".equals(i.getAction())) Alarm.bugun(c);
        Alarm.kur(c);
        ShizuWidget.yenile(c);
    }
}
