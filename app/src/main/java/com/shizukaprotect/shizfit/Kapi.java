// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Uygulama yalnızca kendi içindeki sayfayı gösterir; başka adrese geçişi engeller. */
public class Kapi extends WebViewClient {
    static boolean bizim(String url) {
        return url != null && url.startsWith("file:///android_asset/index.html");
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest i) {
        return true;
    }
}
