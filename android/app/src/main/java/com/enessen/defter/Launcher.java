package com.enessen.defter;

import android.Manifest;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import com.google.androidbrowserhelper.trusted.LauncherActivity;
import com.google.androidbrowserhelper.trusted.TwaLauncher;
import com.google.firebase.messaging.FirebaseMessaging;

/**
 * Noteberry'yi mümkünse Chrome içinde açar (Samsung Internet sayfanın renklerini zorla
 * koyulaştırıyordu). Açmadan önce bildirim izni ister ve uygulamanın kendi bildirim
 * anahtarını (FCM token) adrese ekler; böylece bildirimler Chrome'dan değil doğrudan
 * Noteberry'den gelir.
 */
public class Launcher extends LauncherActivity {
    private static final String[] CHROME = {
        "com.android.chrome", "com.chrome.beta", "com.chrome.dev", "com.chrome.canary"
    };
    static final String PREFS = "notova";
    private boolean launched = false;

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

    @Override
    protected boolean shouldLaunchImmediately() {
        // İzin ve anahtar işini bitirince kendimiz açıyoruz (en fazla ~2,5 sn bekler).
        SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && !sp.getBoolean("asked", false)) {
            sp.edit().putBoolean("asked", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7);
            return false;
        }
        fetchTokenThenLaunch();
        return false;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code == 7) fetchTokenThenLaunch();
    }

    private void fetchTokenThenLaunch() {
        Handler h = new Handler(Looper.getMainLooper());
        h.postDelayed(this::launchOnce, getToken() == null ? 2500 : 600);
        try {
            FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> {
                if (t.isSuccessful() && t.getResult() != null) saveToken(this, t.getResult());
                h.post(this::launchOnce);
            });
        } catch (Exception e) {
            h.post(this::launchOnce);
        }
    }

    private void launchOnce() {
        if (launched || isFinishing()) return;
        launched = true;
        launchTwa();
    }

    static void saveToken(android.content.Context c, String tok) {
        c.getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString("tok", tok).apply();
    }

    private String getToken() {
        return getSharedPreferences(PREFS, MODE_PRIVATE).getString("tok", null);
    }

    @Override
    protected Uri getLaunchingUrl() {
        Uri u = super.getLaunchingUrl();
        String tok = getToken();
        boolean on = Build.VERSION.SDK_INT < 33
                || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        if (tok == null || u == null) return u;
        return u.buildUpon().appendQueryParameter("ntok", tok).appendQueryParameter("nperm", on ? "1" : "0").build();
    }
}
