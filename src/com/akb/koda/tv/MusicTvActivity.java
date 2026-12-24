package com.akb.koda.tv;

import android.accessibilityservice.AccessibilityServiceInfo;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.os.SystemClock;
import android.text.TextUtils;
import android.util.Log;
import android.view.Gravity;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityManager;
import android.view.accessibility.AccessibilityNodeProvider;
import android.view.inputmethod.InputMethodManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ProgressBar;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Full-screen Apple Music WebView wrapper for Android TV with D-pad TV overlay and sign-in support.
 */
public class MusicTvActivity extends Activity {
    static final String TAG = "koda";
    private static final String HOME = "https://music.apple.com/search";
    private static final Pattern STOREFRONT = Pattern.compile("[a-z]{2}");
    private static final ViewGroup.LayoutParams FILL = new ViewGroup.LayoutParams(-1, -1);

    private FrameLayout pages;
    private WebView web;
    private final ArrayList<WebView> popups = new ArrayList<>();
    private RemotePointer pointer;
    private String pageJs;
    private String authJs;
    private boolean siOkDown;
    private boolean tv;
    private boolean okDown, okHeld;
    private boolean pageReady;
    private View splash;
    private FrameLayout root;
    private final Runnable splashTimeout = new Runnable() { @Override public void run() { hideSplash(); } };
    private int splashGen;
    private boolean started, dreaming, bgPlay;
    private volatile boolean screenReader;
    private final AccessibilityManager.AccessibilityStateChangeListener a11yChanged = new AccessibilityManager.AccessibilityStateChangeListener() { @Override public void onAccessibilityStateChanged(boolean on) {checkScreenReader();} };
    private final AccessibilityManager.TouchExplorationStateChangeListener touchChanged = new AccessibilityManager.TouchExplorationStateChangeListener() { @Override public void onTouchExplorationStateChanged(boolean on) {checkScreenReader();} };

    private final BroadcastReceiver dreams = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            dreaming = Intent.ACTION_DREAMING_STARTED.equals(i.getAction());
        }
    };
    private final Runnable pauseIfLeft = new Runnable() { @Override public void run() {
        if (started || dreaming) return;
        Log.i(TAG, "left the app: pause");
        web.evaluateJavascript("try{MusicKit.getInstance().pause()}catch(e){}", null);
    } };
    private String storefrontReload;
    private String pendingPlay;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        bgPlay = getSharedPreferences("musictv", MODE_PRIVATE).getBoolean("bg_play", false);
        CookieManager.getInstance().setAcceptCookie(true);
        AccessibilityManager am = (AccessibilityManager) getSystemService(ACCESSIBILITY_SERVICE);
        am.addAccessibilityStateChangeListener(a11yChanged);
        am.addTouchExplorationStateChangeListener(touchChanged);
        checkScreenReader();

        pages = new FrameLayout(this);
        pages.setBackgroundColor(Color.BLACK);
        web = newPage();
        pages.addView(web, FILL);
        web.addJavascriptInterface(new Bridge(), "MusicTvBridge");

        root = new FrameLayout(this);
        root.addView(pages, FILL);
        setContentView(root);
        showSplash();

        pointer = new RemotePointer(this, new java.util.function.Supplier<WebView>() { @Override public WebView get() { return top(); } }, new Runnable() { @Override public void run() {web.evaluateJavascript("window.__mtv&&__mtv.wake(2500)", null);} });
        pointer.setVisibility(View.INVISIBLE);
        pages.post(new Runnable() { @Override public void run() { attachPointer(); } });

        authJs = raw("auth_remote");
        pageJs = "window.__mtvVersion=" + js(versionName()) + ";\nif(!window.__mtvLoaded){window.__mtvLoaded=true;\n"
                + raw("web_hook") + "\n" + raw("app_locale") + "\n"
                + raw("ui_shell") + "\n" + raw("ui_views") + "\n" + raw("ui_player")
                + "\nwindow.__mtvApp&&__mtvApp.boot();\n}";
        web.loadUrl(home());
        playFrom(getIntent());

        IntentFilter f = new IntentFilter(Intent.ACTION_DREAMING_STARTED);
        f.addAction(Intent.ACTION_DREAMING_STOPPED);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(dreams, f, 2 /* Context.RECEIVER_NOT_EXPORTED, API 33 */);
        else registerReceiver(dreams, f);
    }

    @Override
    protected void onStart() {
        super.onStart();
        started = true;
        pages.removeCallbacks(pauseIfLeft);
        stopService(new Intent(this, BgPlayService.class));
        checkScreenReader();
    }

    @Override
    protected void onStop() {
        super.onStop();
        started = false;
        if (bgPlay) {
            try {
                startForegroundService(new Intent(this, BgPlayService.class));
            } catch (Exception e) {
                Log.w(TAG, "bg service start failed", e);
            }
        } else {
            pages.postDelayed(pauseIfLeft, 1200);
        }
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        playFrom(i);
    }

    private void playFrom(Intent i) {
        String cmd = i == null ? null : i.getStringExtra("cmd");
        if (cmd != null && cmd.matches("next|prev|pause|play|toggle|favorite|unfavorite")) {
            Log.i(TAG, "cmd " + cmd);
            web.evaluateJavascript("window.__mtvApp&&__mtvApp.command('" + cmd + "')", null);
        }
        String id = i == null ? null : i.getStringExtra("play");
        if (id == null || !id.matches("[A-Za-z0-9._-]{1,100}")) return;
        Log.i(TAG, "play " + id);
        showSplash();
        pendingPlay = id;
        flushPlay();
    }

    private void flushPlay() {
        if (pendingPlay == null || !pageReady) return;
        web.evaluateJavascript("window.__mtvPlay='" + pendingPlay + "';window.__mtvApp&&__mtvApp.flushPlay()", null);
    }

    private void attachPointer() {
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(-1, -1,
                WindowManager.LayoutParams.TYPE_APPLICATION_PANEL,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                        | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                PixelFormat.TRANSLUCENT);
        lp.token = pages.getWindowToken();
        lp.setTitle("mtv pointer");
        getWindowManager().addView(pointer, lp);
    }

    private View makeSplash() {
        float dp = getResources().getDisplayMetrics().density;
        int screenW = getResources().getDisplayMetrics().widthPixels;
        FrameLayout f = new FrameLayout(this);
        f.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[] { 0xFF212630, 0xFF1D1E24, 0xFF26232A }));

        int logoId = res("splash_logo", "drawable");
        if (logoId != 0) {
            ImageView logo = new ImageView(this);
            logo.setImageResource(logoId);
            logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
            int logoW = (screenW * 3) / 5;
            int logoH = Math.max(1, Math.round(logoW * 364f / 1200f));
            f.addView(logo, new FrameLayout.LayoutParams(logoW, logoH, Gravity.CENTER));
        }

        ProgressBar spinner = new ProgressBar(this, null, android.R.attr.progressBarStyle);
        spinner.setIndeterminate(true);
        spinner.setIndeterminateTintList(ColorStateList.valueOf(Color.WHITE));
        int sz = (int) (36 * dp);
        FrameLayout.LayoutParams spLp = new FrameLayout.LayoutParams(sz, sz, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        spLp.bottomMargin = (int) (48 * dp);
        f.addView(spinner, spLp);

        return f;
    }

    private int res(String name, String type) {
        int id = getResources().getIdentifier(name, type, getPackageName());
        return id != 0 ? id : getResources().getIdentifier(name, type, MusicTvActivity.class.getPackage().getName());
    }

    private void showSplash() {
        splashGen++;
        pages.removeCallbacks(splashTimeout);
        pages.postDelayed(splashTimeout, 25000);
        if (splash != null) return;
        splash = makeSplash();
        root.addView(splash, FILL);
    }

    private void hideSplash() {
        if (splash == null) return;
        View v = splash;
        splash = null;
        pages.removeCallbacks(splashTimeout);
        if (!tv) { pointer.setVisibility(View.VISIBLE); pointer.show(); }
        v.animate().alpha(0).setDuration(300).withEndAction(new Runnable() { @Override public void run() {
            if (v.getParent() != null) ((ViewGroup) v.getParent()).removeView(v);
        } });
        Log.i(TAG, "splash off");
    }

    private String versionName() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "1.0.0";
        }
    }

    private String raw(String name) {
        int id = res(name, "raw");
        if (id == 0) return "";
        try (InputStream in = getResources().openRawResource(id)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return out.toString("UTF-8");
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private WebView top() {
        return popups.isEmpty() ? web : popups.get(popups.size() - 1);
    }

    private String home() {
        String sf = getSharedPreferences("musictv", MODE_PRIVATE).getString("storefront", "");
        return STOREFRONT.matcher(sf).matches() ? "https://music.apple.com/" + sf + "/search" : HOME;
    }

    private void checkScreenReader() {
        AccessibilityManager am = (AccessibilityManager) getSystemService(ACCESSIBILITY_SERVICE);
        screenReader = am.isTouchExplorationEnabled() || !am.getEnabledAccessibilityServiceList(
                AccessibilityServiceInfo.FEEDBACK_SPOKEN | AccessibilityServiceInfo.FEEDBACK_BRAILLE).isEmpty();
    }

    private WebView newPage() {
        WebView v = new WebView(this) {
            @Override
            public AccessibilityNodeProvider getAccessibilityNodeProvider() {
                return screenReader ? super.getAccessibilityNodeProvider() : null;
            }
        };
        WebSettings s = v.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setUserAgentString(desktop(s.getUserAgentString()));
        CookieManager.getInstance().setAcceptThirdPartyCookies(v, true);
        v.setFocusable(true);
        v.setFocusableInTouchMode(true);
        v.setBackgroundColor(Color.BLACK);
        v.setWebViewClient(client);
        v.setWebChromeClient(chrome);
        return v;
    }

    private static String desktop(String ua) {
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(ua);
        String major = m.find() ? m.group(1) : "140";
        return "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"
                + major + ".0.0.0 Safari/537.36";
    }

    private static boolean apple(Uri u) {
        String h = u == null ? null : u.getHost();
        return h != null && (h.equals("apple.com") || h.endsWith(".apple.com"));
    }

    private static boolean useless(Uri u) {
        String host = u.getHost(), path = u.getPath();
        if (host == null || path == null) return false;
        if (host.equals("mvod.itunes.apple.com") && path.startsWith("/itunes-assets/")) return true;
        if (host.endsWith("mzstatic.com") && path.endsWith(".webp")) return true;
        return host.equals("xp.apple.com");
    }

    private WebResourceResponse empty() {
        WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        r.setStatusCodeAndReasonPhrase(204, "No Content");
        return r;
    }

    private final WebViewClient client = new WebViewClient() {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (useless(r.getUrl())) return empty();
            return null;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (r.isForMainFrame()) {
                Log.i(TAG, "navigate " + r.getUrl() + " redirect=" + r.isRedirect() + " gesture=" + r.hasGesture());
            }
            String scheme = r.getUrl().getScheme();
            if ("https".equals(scheme) || "http".equals(scheme)) return false;
            Log.i(TAG, "not opening " + r.getUrl());
            return true;
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            if (v != web) {
                if (signinPage(url) && !authJs.isEmpty()) {
                    String lang = getSharedPreferences("musictv", MODE_PRIVATE).getString("lang", "");
                    v.evaluateJavascript("window.__mtvLang=" + js(lang) + ";\n" + authJs, null);
                    pointer.setVisibility(View.INVISIBLE);
                }
                return;
            }
            if (!apple(Uri.parse(url))) return;
            Log.i(TAG, "page finished " + url);
            v.evaluateJavascript(pageJs, null);
            pageReady = true;
            flushPlay();
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame()) return;
            Log.w(TAG, "load failed: " + e.getDescription() + " " + r.getUrl());
            String url = r.getUrl().toString();
            String html = "<html><body style='background:#000;color:#ddd;font:22px sans-serif;"
                    + "display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0'"
                    + " onclick=\"location.replace(" + TextUtils.htmlEncode(js(url)) + ")\">"
                    + "<p>" + TextUtils.htmlEncode(getString(res("error_open", "string"), r.getUrl().getHost())) + "</p>"
                    + "<p style='color:#888;font-size:16px'>" + TextUtils.htmlEncode(String.valueOf(e.getDescription())) + "</p>"
                    + "<p>" + TextUtils.htmlEncode(getString(res("error_retry", "string"))) + "</p></body></html>";
            v.loadDataWithBaseURL(null, html, "text/html", "utf-8", url);
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            Log.w(TAG, "renderer gone, crashed=" + d.didCrash());
            if (v == web) {
                pageReady = false;
                for (WebView p : popups) { pages.removeView(p); p.destroy(); }
                popups.clear();
                pages.removeView(web);
                web.destroy();
                web = newPage();
                pages.addView(web, 0, FILL);
                web.loadUrl(home());
            } else {
                close(v);
            }
            return true;
        }
    };

    private final WebChromeClient chrome = new WebChromeClient() {
        @Override
        public void onPermissionRequest(PermissionRequest r) {
            for (String res : r.getResources()) {
                if (PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID.equals(res) && apple(r.getOrigin())) {
                    r.grant(new String[] { res });
                    return;
                }
            }
            Log.i(TAG, "denied " + TextUtils.join(",", r.getResources()) + " for " + r.getOrigin());
            r.deny();
        }

        @Override
        public boolean onCreateWindow(WebView v, boolean dialog, boolean gesture, Message result) {
            WebView p = newPage();
            popups.add(p);
            pages.addView(p, FILL);
            ((WebView.WebViewTransport) result.obj).setWebView(p);
            result.sendToTarget();
            Log.i(TAG, "popup opened");
            return true;
        }

        @Override
        public void onCloseWindow(WebView w) {
            close(w);
        }
    };

    private final class Bridge {
        @JavascriptInterface
        public void mode(String m) {
            runOnUiThread(new Runnable() { @Override public void run() {setTv("tv".equals(m));} });
        }

        @JavascriptInterface
        public void keyboard() {
            keyboard(0, 0);
        }

        @JavascriptInterface
        public void keyboard(float x, float y) {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (!web.hasFocus()) {
                    web.requestFocus();
                    web.requestFocusFromTouch();
                }
                if (x > 0 && y > 0 && web.hasWindowFocus()) tapAt(web, x, y);
                web.postDelayed(new Runnable() { @Override public void run() {
                    InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
                    if (imm != null) {
                        imm.restartInput(web);
                        imm.showSoftInput(web, InputMethodManager.SHOW_FORCED);
                    }
                } }, 80);
            } });
        }

        @JavascriptInterface
        public void ready() {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (!pageReady) return;
                int gen = splashGen;
                web.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                    @Override
                    public void onComplete(long id) {
                        if (gen == splashGen) hideSplash();
                    }
                });
            } });
        }

        @JavascriptInterface
        public void played() {
            runOnUiThread(new Runnable() { @Override public void run() {pendingPlay = null;} });
        }

        @JavascriptInterface
        public void playing(boolean on) {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } });
        }

        @JavascriptInterface
        public void bgPlay(boolean on) {
            runOnUiThread(new Runnable() { @Override public void run() {
                bgPlay = on;
                getSharedPreferences("musictv", MODE_PRIVATE).edit().putBoolean("bg_play", on).apply();
                if (!on) stopService(new Intent(MusicTvActivity.this, BgPlayService.class));
            } });
        }

        @JavascriptInterface
        public void lang(String l) {
            if (l != null && l.matches("|[a-z]{2}")) {
                getSharedPreferences("musictv", MODE_PRIVATE).edit().putString("lang", l).apply();
            }
        }

        @JavascriptInterface
        public void storefront(String account, String page) {
            if (account == null || !STOREFRONT.matcher(account).matches()) return;
            getSharedPreferences("musictv", MODE_PRIVATE).edit().putString("storefront", account).apply();
            if (account.equals(page)) return;
            runOnUiThread(new Runnable() { @Override public void run() {
                if (account.equals(storefrontReload)) return;
                storefrontReload = account;
                Log.i(TAG, "storefront " + page + " -> " + account + ": reopening");
                showSplash();
                pageReady = false;
                web.loadUrl(home());
            } });
        }

        @JavascriptInterface
        public void reload() {
            runOnUiThread(new Runnable() { @Override public void run() {
                showSplash();
                pageReady = false;
                web.reload();
            } });
        }

        @JavascriptInterface
        public void exit() {
            runOnUiThread(new Runnable() { @Override public void run() {moveTaskToBack(true);} });
        }
    }

    private void setTv(boolean on) {
        tv = on;
        pointer.setVisibility(on ? View.INVISIBLE : View.VISIBLE);
        if (!on) pointer.show();
        Log.i(TAG, on ? "tv mode" : "auth mode");
    }

    private void tvKey(String name) {
        web.evaluateJavascript("window.__mtvApp&&__mtvApp.key('" + name + "')", null);
    }

    private boolean tvDispatch(KeyEvent e) {
        int k = e.getKeyCode();
        boolean down = e.getAction() == KeyEvent.ACTION_DOWN;
        String dir = k == KeyEvent.KEYCODE_DPAD_UP ? "up" : k == KeyEvent.KEYCODE_DPAD_DOWN ? "down"
                : k == KeyEvent.KEYCODE_DPAD_LEFT ? "left" : k == KeyEvent.KEYCODE_DPAD_RIGHT ? "right" : null;
        if (dir != null) {
            if (down) tvKey(dir);
            return true;
        }
        if (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER
                || k == KeyEvent.KEYCODE_NUMPAD_ENTER || k == KeyEvent.KEYCODE_BUTTON_A) {
            if (down && e.getRepeatCount() == 0) { okDown = true; okHeld = false; }
            else if (down && e.getRepeatCount() == 1 && okDown) { okHeld = true; tvKey("hold"); }
            else if (!down && okDown) { okDown = false; if (!okHeld) tvKey("ok"); }
            return true;
        }
        if (k == KeyEvent.KEYCODE_MENU) {
            if (down && e.getRepeatCount() == 0) tvKey("hold");
            return true;
        }
        return false;
    }

    private boolean signinOnTop() {
        if (popups.isEmpty() || authJs.isEmpty()) return false;
        return signinPage(top().getUrl());
    }

    private static boolean signinPage(String url) {
        String h = url == null ? null : Uri.parse(url).getHost();
        return "idmsa.apple.com".equals(h) || "authorize.music.apple.com".equals(h);
    }

    private boolean signinDispatch(KeyEvent e) {
        int k = e.getKeyCode();
        boolean down = e.getAction() == KeyEvent.ACTION_DOWN;
        WebView p = top();
        String dir = k == KeyEvent.KEYCODE_DPAD_UP ? "up" : k == KeyEvent.KEYCODE_DPAD_DOWN ? "down"
                : k == KeyEvent.KEYCODE_DPAD_LEFT ? "left" : k == KeyEvent.KEYCODE_DPAD_RIGHT ? "right" : null;
        if (dir != null) {
            if (down) p.evaluateJavascript("window.__mtvAuth&&__mtvAuth.key('" + dir + "')", null);
            return true;
        }
        if (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER || k == KeyEvent.KEYCODE_NUMPAD_ENTER) {
            if (down && e.getRepeatCount() == 0) siOkDown = true;
            else if (!down && siOkDown) {
                siOkDown = false;
                p.evaluateJavascript("window.__mtvAuth?__mtvAuth.key('ok'):''", new android.webkit.ValueCallback<String>() { @Override public void onReceiveValue(String r) {
                    Matcher m = Pattern.compile("tap:(\\d+),(\\d+)").matcher(r == null ? "" : r);
                    if (m.find()) tapAt(p, Float.parseFloat(m.group(1)), Float.parseFloat(m.group(2)));
                } });
            }
            return true;
        }
        return false;
    }

    private void tapAt(WebView v, float cssX, float cssY) {
        float d = getResources().getDisplayMetrics().density;
        float x = cssX * d, y = cssY * d;
        long t = SystemClock.uptimeMillis();
        v.requestFocus();
        MotionEvent down = MotionEvent.obtain(t, t, MotionEvent.ACTION_DOWN, x, y, 0);
        down.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        v.dispatchTouchEvent(down);
        down.recycle();
        v.postDelayed(new Runnable() { @Override public void run() {
            MotionEvent up = MotionEvent.obtain(t, SystemClock.uptimeMillis(),
                    MotionEvent.ACTION_UP, x, y, 0);
            up.setSource(InputDevice.SOURCE_TOUCHSCREEN);
            v.dispatchTouchEvent(up);
            up.recycle();
        } }, 40);
    }

    private void close(WebView p) {
        if (!popups.remove(p)) return;
        pages.removeView(p);
        p.destroy();
        if (!tv && popups.isEmpty()) pointer.setVisibility(View.VISIBLE);
        Log.i(TAG, "popup closed");
        if (popups.isEmpty()) keepSession();
    }

    private static final String[] SESSION = { "media-user-token", "itre", "itspod", "itua", "pldfltcid", "pltvcid" };
    private static final String SIGNIN_HOST = "https://authorize.music.apple.com/", SITE = "https://music.apple.com/";

    private void keepSession() {
        CookieManager cm = CookieManager.getInstance();
        String from = cm.getCookie(SIGNIN_HOST), site = cm.getCookie(SITE);
        if (cookie(from, SESSION[0]) == null || cookie(site, SESSION[0]) != null) return;
        ArrayList<String> copied = new ArrayList<>();
        for (String name : SESSION) {
            String v = cookie(from, name);
            if (v == null || cookie(site, name) != null) continue;
            cm.setCookie(SITE, name + "=" + v + "; Domain=.apple.com; Path=/; Secure; Max-Age=15552000");
            copied.add(name);
        }
        cm.flush();
        Log.i(TAG, "session cookies copied " + copied);
        showSplash();
        pageReady = false;
        web.evaluateJavascript("window.__mtv&&__mtv.diag({ev:'session-cookies-copied',names:"
                + js(TextUtils.join(",", copied)) + "})", new android.webkit.ValueCallback<String>() { @Override public void onReceiveValue(String r) {web.loadUrl(home());} });
    }

    private static String cookie(String header, String name) {
        if (header == null) return null;
        for (String part : header.split(";")) {
            int eq = part.indexOf('=');
            if (eq > 0 && part.substring(0, eq).trim().equals(name)) {
                String v = part.substring(eq + 1).trim();
                return v.isEmpty() ? null : v;
            }
        }
        return null;
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (splash != null && k != KeyEvent.KEYCODE_BACK) return true;
        if (tv && tvDispatch(e)) return true;
        if (signinOnTop() && signinDispatch(e)) return true;
        if (!tv && RemotePointer.handles(k)) return pointer.onKey(e);
        if (k == KeyEvent.KEYCODE_BACK) {
            if (e.getAction() == KeyEvent.ACTION_UP && !e.isCanceled()) back();
            return true;
        }
        String js = media(k);
        if (js != null) {
            if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) {
                web.evaluateJavascript("(function(){try{var m=MusicKit.getInstance();" + js
                        + "}catch(e){console.log('mtv media: '+e)}})()", null);
            }
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    private static String media(int k) {
        switch (k) {
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: case KeyEvent.KEYCODE_HEADSETHOOK:
                return "m.isPlaying?m.pause():m.play()";
            case KeyEvent.KEYCODE_MEDIA_PLAY: return "m.play()";
            case KeyEvent.KEYCODE_MEDIA_PAUSE: case KeyEvent.KEYCODE_MEDIA_STOP: return "m.pause()";
            case KeyEvent.KEYCODE_MEDIA_NEXT: return "m.skipToNextItem()";
            case KeyEvent.KEYCODE_MEDIA_PREVIOUS: return "m.skipToPreviousItem()";
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: return "m.seekToTime(m.currentPlaybackTime+15)";
            case KeyEvent.KEYCODE_MEDIA_REWIND: return "m.seekToTime(Math.max(0,m.currentPlaybackTime-15))";
        }
        return null;
    }

    private void back() {
        if (tv) {
            web.evaluateJavascript("window.__mtvApp?__mtvApp.key('back'):false", new android.webkit.ValueCallback<String>() { @Override public void onReceiveValue(String r) {
                if (!"true".equals(r)) moveTaskToBack(true);
            } });
            return;
        }
        pointer.show();
        if (!popups.isEmpty()) {
            WebView p = top();
            if (p.canGoBack()) p.goBack();
            else close(p);
        } else {
            web.evaluateJavascript("window.__mtvApp?(__mtvApp.show(),true):false", new android.webkit.ValueCallback<String>() { @Override public void onReceiveValue(String r) {
                if ("true".equals(r)) return;
                if (web.canGoBack()) web.goBack();
                else moveTaskToBack(true);
            } });
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onDestroy() {
        unregisterReceiver(dreams);
        AccessibilityManager am = (AccessibilityManager) getSystemService(ACCESSIBILITY_SERVICE);
        am.removeAccessibilityStateChangeListener(a11yChanged);
        am.removeTouchExplorationStateChangeListener(touchChanged);
        stopService(new Intent(this, BgPlayService.class));
        if (pointer.isAttachedToWindow()) getWindowManager().removeViewImmediate(pointer);
        for (WebView p : popups) p.destroy();
        web.destroy();
        super.onDestroy();
    }

    private static String js(String s) {
        return "'" + s.replace("\\", "\\\\").replace("'", "\\'").replace("<", "\\x3c") + "'";
    }
}
