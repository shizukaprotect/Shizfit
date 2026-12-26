// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.webkit.JsPromptResult;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

/** Sayfadaki prompt("shizfit:komut|veri") çağrılarını uygulamaya iletir. */
public class Kopru extends WebChromeClient {
    MainActivity a;

    Kopru(MainActivity a) {
        this.a = a;
    }

    @Override
    public boolean onJsPrompt(WebView w, String url, String m, String d, JsPromptResult r) {
        if (!m.startsWith("shizfit:")) return false;
        if (!Kapi.bizim(url)) {
            r.confirm("");
            return true;
        }
        int i = m.indexOf("|");
        r.confirm(a.komut(m.substring(8, i), m.substring(i + 1)));
        return true;
    }
}
