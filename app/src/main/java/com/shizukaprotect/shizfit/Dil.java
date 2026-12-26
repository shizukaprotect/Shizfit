// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.content.Context;
import java.util.Locale;

/** Bildirim ve widget yazıları uygulamada seçilen dili izler; seçim yoksa telefonun dilini. */
class Dil {
    static boolean tr(Context c) {
        String d = c.getSharedPreferences("shizfit", Context.MODE_PRIVATE).getString("dil", "");
        return d.isEmpty() ? Locale.getDefault().getLanguage().equals("tr") : d.equals("tr");
    }

    static String sec(Context c, String tr, String en) {
        return tr(c) ? tr : en;
    }
}
