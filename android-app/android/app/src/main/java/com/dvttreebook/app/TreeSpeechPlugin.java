package com.dvttreebook.app;

import android.content.Intent;
import android.os.Build;
import android.speech.tts.Voice;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Giọng đọc của máy (Android TextToSpeech) chạy trong dịch vụ nền → đọc tiếp khi khoá màn hình, như app Folio.
 * Trang web gửi cả loạt câu (id + chữ); máy tự đọc lần lượt, báo lại câu đang đọc để trang tô sáng / lưu vị trí.
 */
@CapacitorPlugin(name = "TreeSpeech")
public class TreeSpeechPlugin extends Plugin {
    static TreeSpeechPlugin instance;

    @Override
    public void load() {
        instance = this;
    }

    void emit(String event, JSObject data) {
        notifyListeners(event, data, true);
    }

    private void ensureService(PluginCall call) {
        Intent i = new Intent(getContext(), SpeechService.class);
        if (Build.VERSION.SDK_INT >= 26) getContext().startForegroundService(i);
        else getContext().startService(i);
    }

    // speak({ items: [{ id, text }], replace, rate, voice, title, artist })
    @PluginMethod
    public void speak(PluginCall call) {
        JSArray arr = call.getArray("items");
        List<SpeechService.Item> items = new ArrayList<>();
        try {
            for (int k = 0; k < arr.length(); k++) {
                JSONObject o = arr.getJSONObject(k);
                items.add(new SpeechService.Item(o.getString("id"), o.getString("text")));
            }
        } catch (Exception e) {
            call.reject("Danh sách câu không hợp lệ: " + e.getMessage());
            return;
        }
        SpeechService.Request r = new SpeechService.Request();
        r.items = items;
        r.replace = call.getBoolean("replace", false);
        r.rate = call.getFloat("rate", 1f);
        r.voice = call.getString("voice", "");
        r.title = call.getString("title", "Tree Ebook");
        r.artist = call.getString("artist", "");
        SpeechService.post(r);
        ensureService(call);
        call.resolve();
    }

    // hold({ on, playing, title, artist }): giữ app chạy khi khoá máy trong lúc trang tự đọc (giọng VieNeu)
    @PluginMethod
    public void hold(PluginCall call) {
        boolean on = call.getBoolean("on", false);
        SpeechService.hold(on, call.getBoolean("playing", true), call.getString("title", "Tree Ebook"), call.getString("artist", ""));
        if (on) ensureService(call);
        call.resolve();
    }

    @PluginMethod
    public void pause(PluginCall call) { SpeechService.control("pause"); call.resolve(); }

    @PluginMethod
    public void resume(PluginCall call) { SpeechService.control("resume"); call.resolve(); }

    @PluginMethod
    public void stop(PluginCall call) { SpeechService.control("stop"); call.resolve(); }

    @PluginMethod
    public void setRate(PluginCall call) {
        SpeechService.setRate(call.getFloat("rate", 1f));
        call.resolve();
    }

    @PluginMethod
    public void getVoices(PluginCall call) {
        SpeechService.withTts(getContext(), (tts) -> {
            JSArray out = new JSArray();
            try {
                if (tts.getVoices() != null) {
                    for (Voice v : tts.getVoices()) {
                        JSObject o = new JSObject();
                        o.put("name", v.getName());
                        o.put("lang", v.getLocale().toLanguageTag());
                        o.put("network", v.isNetworkConnectionRequired());
                        o.put("quality", v.getQuality());
                        out.put(o);
                    }
                }
            } catch (Exception ignored) { }
            JSObject res = new JSObject();
            res.put("voices", out);
            call.resolve(res);
        });
    }
}
