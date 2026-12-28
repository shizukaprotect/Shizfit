// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.app.Activity;
import android.os.Bundle;
import android.widget.ScrollView;
import android.widget.TextView;

/** Health Connect'in izin ekranındaki "neden isteniyor" bağlantısı bu sayfayı açar; Android olmasını şart koşar. */
public class SaglikNedeni extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setTitle("Shizfit");
        TextView y = new TextView(this);
        int p = Math.round(24 * getResources().getDisplayMetrics().density);
        y.setPadding(p, p, p, p);
        y.setTextSize(17);
        y.setTextColor(0xFFF0F2F7);
        y.setText(Dil.sec(this,
            "Shizfit ve Health Connect\n\nShizfit, bitirdiğin antrenmanın adını, başlangıcını ve bitişini Health Connect'e yazar. Böylece bu kaydı okumasına izin verdiğin diğer uygulamalarda da görünür.\n\nShizfit hiçbir sağlık verini okumaz ve internete bağlanmaz. İzni istediğin zaman geri alabilirsin; daha önce yazılanları Health Connect'ten silebilirsin.",
            "Shizfit and Health Connect\n\nShizfit writes the name, start and end of the workouts you finish to Health Connect, so that other apps you allow to read them can show them too.\n\nShizfit reads none of your health data and does not connect to the internet. You can take the permission back at any time and delete what was written in Health Connect."));
        ScrollView s = new ScrollView(this);
        s.setBackgroundColor(0xFF0B0D12);
        s.addView(y);
        s.setFitsSystemWindows(true);
        setContentView(s);
    }
}
