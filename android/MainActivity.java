package com.marcrleonard.pipsisland;

import android.app.Activity;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Iterator;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Plays the game from the APK's assets. The page is served at https://appassets.androidplatform.net/
 * so it can fetch its scene files (paintings, dialogue, voices) one at a time.
 *
 * Versions up to 1.5 ran from file:///android_asset, which keeps its own saved game. On first launch
 * migrate.html reads that save and hands it over, and index.html gets it before the game starts.
 */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String GAME = "https://" + HOST + "/index.html";
    private WebView game;
    private SharedPreferences prefs;
    private volatile String carried; // JSON of the old save's keys, until index.html takes it

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("app", MODE_PRIVATE);
        game = new WebView(this);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false); // android_asset remains accessible
        settings.setAllowContentAccess(false);
        game.setWebViewClient(new Assets());
        setContentView(game);
        if (state != null) game.restoreState(state);
        else if (prefs.getBoolean("migrated", false)) game.loadUrl(GAME);
        else {
            game.addJavascriptInterface(new Migrate(), "Migrate");
            game.loadUrl("file:///android_asset/migrate.html");
        }
    }

    private final class Migrate {
        @JavascriptInterface public void done(final String found) {
            carried = found;
            game.post(new Runnable() { public void run() {
                game.removeJavascriptInterface("Migrate");
                game.loadUrl(GAME);
            }});
        }
    }

    private final class Assets extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!HOST.equals(url.getHost())) return null;
            String path = url.getPath();
            if (path == null || path.equals("/")) path = "/index.html";
            path = path.substring(1);
            if (path.contains("..")) return missing();
            try {
                InputStream in = getAssets().open(path);
                if (path.equals("index.html") && carried != null) in = withCarriedSave(in);
                return new WebResourceResponse(mime(path), mime(path).startsWith("text") ? "utf-8" : null, in);
            } catch (IOException e) {
                return missing();
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !HOST.equals(request.getUrl().getHost()) && !"file".equals(request.getUrl().getScheme());
        }
    }

    /** Puts the old save into this origin's storage before the game reads it, unless one is already here. */
    private InputStream withCarriedSave(InputStream in) throws IOException {
        StringBuilder script = new StringBuilder("<script>");
        try {
            JSONObject found = new JSONObject(carried);
            for (Iterator<String> keys = found.keys(); keys.hasNext();) {
                String key = keys.next();
                String k = JSONObject.quote(key), v = JSONObject.quote(found.getString(key));
                script.append("if(localStorage.getItem(").append(k).append(")===null)localStorage.setItem(")
                      .append(k).append(',').append(v).append(");");
            }
        } catch (JSONException ignored) {}
        script.append("</script>");
        carried = null;
        prefs.edit().putBoolean("migrated", true).apply();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        byte[] buf = new byte[1 << 16];
        for (int n; (n = in.read(buf)) > 0;) bytes.write(buf, 0, n);
        in.close();
        String html = bytes.toString("UTF-8");
        int head = html.indexOf("<head>");
        html = head < 0 ? script + html : html.substring(0, head + 6) + script + html.substring(head + 6);
        return new ByteArrayInputStream(html.getBytes("UTF-8"));
    }

    private static WebResourceResponse missing() {
        WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        r.setStatusCodeAndReasonPhrase(404, "Not Found");
        return r;
    }

    private static String mime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".mp3")) return "audio/mpeg";
        if (path.endsWith(".js")) return "text/javascript";
        return "application/octet-stream";
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        game.saveState(state);
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) {
            game.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    @Override protected void onPause() {
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        game.onResume();
    }
}
