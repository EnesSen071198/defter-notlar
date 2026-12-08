package com.enessen.defter;

import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;

import com.google.androidbrowserhelper.trusted.LauncherActivity;
import com.google.androidbrowserhelper.trusted.TwaLauncher;

/**
 * Notiko'yu mümkünse Chrome içinde açar. Samsung Internet gibi bazı tarayıcılar
 * kendi "koyu mod"larında sayfanın açık renklerini zorla koyulaştırıyor; Chrome
 * sayfanın renk şemasına uyuyor. Chrome yoksa varsayılan tarayıcıya düşer.
 */
public class Launcher extends LauncherActivity {
    private static final String[] CHROME = {
        "com.android.chrome", "com.chrome.beta", "com.chrome.dev", "com.chrome.canary"
    };

    @Override
    protected TwaLauncher createTwaLauncher() {
        PackageManager pm = getPackageManager();
        for (String p : CHROME) {
            try {
                ApplicationInfo ai = pm.getApplicationInfo(p, 0);
                if (ai.enabled) return new TwaLauncher(this, p);
            } catch (PackageManager.NameNotFoundException ignored) { }
        }
        return super.createTwaLauncher();
    }
}
