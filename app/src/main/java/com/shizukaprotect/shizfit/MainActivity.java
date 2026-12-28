// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.app.Activity;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;
import android.view.Window;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.json.JSONObject;

/** Arayüz assets/index.html içinde; bu sınıf onu gösterir ve telefon özelliklerini sağlar. */
public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    WebView web;
    TextToSpeech ses;
    boolean sesHazir;
    static final int YEDEK = 11, YUKLE = 12, EN_BUYUK = 2_000_000;
    long dinBitis; // süren dinlenmenin bitiş anı, yoksa 0
    String dinMetin = "";
    String yedek; // kaydedilecek yer seçilene kadar bekler

    @Override
    protected void onCreate(Bundle b) {
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(0xFF161A22);
        w.setNavigationBarColor(0xFF161A22);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0B0D12);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setGeolocationEnabled(false);
        s.setUserAgentString(s.getUserAgentString() + " ShizfitApp/1");
        web.setWebChromeClient(new Kopru(this));
        web.setWebViewClient(new Kapi());
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        ses = new TextToSpeech(this, this);
    }

    @Override
    public void onInit(int durum) {
        if (durum == TextToSpeech.SUCCESS && ses != null) {
            sesDili();
        }
    }

    void sesDili() {
        if (ses != null) sesHazir = ses.setLanguage(Dil.tr(this) ? new Locale("tr", "TR") : Locale.US) >= 0;
    }

    SharedPreferences kayit() {
        return getSharedPreferences("shizfit", Context.MODE_PRIVATE);
    }

    /** JavaScript'ten gelen komutlar. */
    String komut(String c, String v) {
        if (c.equals("load")) return kayit().getString("durum", "");
        if (c.equals("dil") && !v.equals(kayit().getString("dil", ""))) {
            kayit().edit().putString("dil", v).apply();
            sesDili();
        }
        if (c.equals("save")) kayit().edit().putString("durum", v).apply();
        if (c.equals("sched")) {
            kayit().edit().putString("plan", v).apply();
            Alarm.kur(this);
            ShizuWidget.yenile(this);
        }
        if (c.equals("say") && sesHazir) ses.speak(v, TextToSpeech.QUEUE_FLUSH, null, "f");
        if (c.equals("hush") && ses != null) ses.stop();
        if (c.equals("awake")) {
            if (v.equals("1")) getWindow().addFlags(128); else getWindow().clearFlags(128);
        }
        if (c.equals("vib")) ((Vibrator) getSystemService(Context.VIBRATOR_SERVICE)).vibrate(Long.parseLong(v));
        if (c.equals("dinlen")) {
            int i = v.indexOf("|");
            dinBitis = Long.parseLong(v.substring(0, i));
            dinMetin = v.substring(i + 1);
        }
        if (c.equals("yedek")) {
            int i = v.indexOf("|");
            yedek = v.substring(i + 1);
            sec(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").putExtra(Intent.EXTRA_TITLE, v.substring(0, i)), YEDEK);
        }
        if (c.equals("yukle")) sec(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), YUKLE);
        if (c.equals("widget")) {
            AppWidgetManager m = getSystemService(AppWidgetManager.class);
            return m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(this, ShizuWidget.class), null, null) ? "1" : "";
        }
        if (c.equals("exit")) finish();
        if (c.equals("test")) Alarm.goster(this, Dil.sec(this, "Shizu burada!", "Shizu is here!"), Dil.sec(this, "Hatırlatmalar böyle görünecek.", "Reminders will look like this."));
        if (c.equals("status")) return izinVar() ? "granted" : "denied";
        if (c.equals("perm")) izinIste();
        if (c.equals("saglikdurum")) return Saglik.durum(this);
        if (c.equals("saglikizin") && Saglik.durum(this).equals("kapali")) requestPermissions(new String[] {Saglik.IZIN}, 2);
        if (c.equals("saglik") && Saglik.durum(this).equals("acik")) Saglik.yaz(this, v);
        return "";
    }

    void saglikSonucu(boolean oldu) {
        if (!isDestroyed()) js("window.onSaglik(" + oldu + ")");
    }

    void sec(Intent i, int kod) {
        try {
            startActivityForResult(i.addCategory(Intent.CATEGORY_OPENABLE), kod);
        } catch (ActivityNotFoundException e) {
            js("window.onYedekOldu(false)");
        }
    }

    void js(String s) {
        web.evaluateJavascript(s, null);
    }

    /** Dosyayı sistemin seçicisi açar; uygulamanın depolama izni yoktur. */
    @Override
    protected void onActivityResult(int kod, int sonuc, Intent veri) {
        super.onActivityResult(kod, sonuc, veri);
        Uri yer = veri == null ? null : veri.getData();
        if (sonuc != RESULT_OK || yer == null) return;
        if (kod == YEDEK && yedek != null) {
            boolean oldu = false;
            try (OutputStream o = getContentResolver().openOutputStream(yer, "wt")) {
                if (o != null) {
                    o.write(yedek.getBytes(StandardCharsets.UTF_8));
                    oldu = true;
                }
            } catch (IOException | SecurityException e) {
                oldu = false;
            }
            yedek = null;
            js("window.onYedekOldu(" + oldu + ")");
        }
        if (kod == YUKLE) js("window.onYedek(" + JSONObject.quote(oku(yer)) + ")");
    }

    String oku(Uri yer) {
        try (InputStream i = getContentResolver().openInputStream(yer)) {
            if (i == null) return "";
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int n = i.read(b); n > 0; n = i.read(b)) {
                o.write(b, 0, n);
                if (o.size() > EN_BUYUK) return "";
            }
            return new String(o.toByteArray(), StandardCharsets.UTF_8);
        } catch (IOException | SecurityException e) {
            return "";
        }
    }

    boolean izinVar() {
        return ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).areNotificationsEnabled();
    }

    void izinIste() {
        if (izinVar()) return;
        int kez = kayit().getInt("izin", 0);
        if (Build.VERSION.SDK_INT >= 33 && kez < 2) {
            kayit().edit().putInt("izin", kez + 1).apply();
            requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 1);
        } else {
            Intent i = new Intent("android.settings.APP_NOTIFICATION_SETTINGS");
            i.putExtra("android.provider.extra.APP_PACKAGE", getPackageName());
            startActivity(i);
        }
    }

    @Override
    public void onRequestPermissionsResult(int k, String[] p, int[] r) {
        if (k == 2) {
            js("window.onSaglikIzin(" + Saglik.durum(this).equals("acik") + ")");
            return;
        }
        web.evaluateJavascript("window.onIzin&&onIzin()", null);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onGeri&&onGeri()", null);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (ses != null) ses.stop();
        if (dinBitis > 0) Dinlenme.kur(this, dinBitis, dinMetin);
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        Dinlenme.iptal(this);
        web.onResume();
        web.evaluateJavascript("window.onIzin&&onIzin()", null);
    }

    @Override
    protected void onDestroy() {
        Dinlenme.iptal(this);
        if (ses != null) ses.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
