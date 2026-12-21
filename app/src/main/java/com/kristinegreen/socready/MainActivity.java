package com.kristinegreen.socready;

import android.app.Activity;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.Locale;

public class MainActivity extends Activity implements TextToSpeech.OnInitListener {

    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private String pendingText = null;
    private float pendingRate = 1f;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        tts = new TextToSpeech(this, this);

        web = new WebView(this);
        web.setBackgroundColor(0xFF0D1017);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new TtsBridge(), "AndroidTTS");
        setContentView(web);

        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl("file:///android_asset/www/index.html");
        }
    }

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS) {
            // Use the phone's default speech engine. Prefer US English, then any English, then the phone's language.
            int r = tts.setLanguage(Locale.US);
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) r = tts.setLanguage(Locale.ENGLISH);
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) tts.setLanguage(Locale.getDefault());
            ttsReady = true;
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { notifyJs("onTtsDone"); }
                @Override public void onError(String id) { notifyJs("onTtsDone"); }
            });
            // Read the card that opened while the engine was still starting.
            String t; float rt;
            synchronized (this) { t = pendingText; rt = pendingRate; pendingText = null; }
            if (t != null) say(t, rt);
        } else {
            notifyJs("onTtsDone");
        }
    }

    private void say(String text, float rate) {
        tts.setSpeechRate(Math.max(0.5f, Math.min(2.0f, rate)));
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "u" + System.currentTimeMillis());
    }

    private void notifyJs(final String fn) {
        runOnUiThread(() -> web.evaluateJavascript(
                "window." + fn + " && window." + fn + "()", null));
    }

    private class TtsBridge {
        @JavascriptInterface
        public boolean isReady() { return true; }

        @JavascriptInterface
        public void speak(String text, float rate) {
            if (text == null) return;
            if (!ttsReady) { synchronized (MainActivity.this) { pendingText = text; pendingRate = rate; } return; }
            say(text, rate);
        }

        @JavascriptInterface
        public void stop() {
            synchronized (MainActivity.this) { pendingText = null; }
            if (tts != null && ttsReady) tts.stop();
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.handleBack ? window.handleBack() : false", value -> {
            if (!"true".equals(value)) {
                MainActivity.super.onBackPressed();
            }
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (tts != null && ttsReady) tts.stop();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
