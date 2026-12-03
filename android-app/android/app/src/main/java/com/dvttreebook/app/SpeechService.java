package com.dvttreebook.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import com.getcapacitor.JSObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.function.Consumer;

/** Dịch vụ nền đọc to: giữ app chạy khi khoá màn hình, hiện nút Phát/Tạm dừng/Dừng trên màn hình khoá. */
public class SpeechService extends Service {
    static class Item {
        final String id, text;
        Item(String id, String text) { this.id = id; this.text = text; }
    }
    static class Request {
        List<Item> items; boolean replace; float rate = 1f; String voice = "", title = "Tree Ebook", artist = "";
    }

    private static final String CHANNEL = "doc-to";
    private static final int NOTI_ID = 7;
    private static final Handler main = new Handler(Looper.getMainLooper());

    // Trạng thái dùng chung (gọi từ plugin trên luồng chính)
    private static final List<Item> items = new ArrayList<>();
    private static int cur = 0;              // câu đang đọc (chỉ số trong items)
    private static boolean playing = false;
    private static float rate = 1f;
    private static String voiceName = "", title = "Tree Ebook", artist = "";
    private static TextToSpeech tts;
    private static boolean ttsReady = false;
    private static final List<Runnable> whenReady = new ArrayList<>();
    private static SpeechService self;
    // "Giữ máy chạy" cho giọng đọc của trang (VieNeu): không dùng TextToSpeech, chỉ giữ app chạy khi khoá máy
    // và hiện nút trên màn hình khoá; bấm nút thì báo cho trang (sự kiện control).
    private static boolean external = false;

    private MediaSession session;
    private PowerManager.WakeLock wake;

    /* ---------------- gọi từ plugin ---------------- */
    static void post(Request r) {
        main.post(() -> {
            rate = r.rate; title = r.title; artist = r.artist;
            boolean voiceChanged = !r.voice.equals(voiceName);
            voiceName = r.voice;
            if (r.replace) { items.clear(); cur = 0; }
            int from = items.size();
            items.addAll(r.items);
            playing = true;
            runWhenReady(() -> {
                applyVoice(voiceChanged);
                tts.setSpeechRate(rate);
                if (r.replace) speakFrom(0);
                else for (int k = from; k < items.size(); k++) say(items.get(k), TextToSpeech.QUEUE_ADD);
                if (self != null) self.update();
            });
        });
    }

    static void hold(boolean on, boolean isPlaying, String t, String a) {
        main.post(() -> {
            external = on;
            if (!on) { playing = false; if (self != null) self.stopSelf(); return; }
            items.clear(); cur = 0;
            if (tts != null) tts.stop();
            playing = isPlaying; title = t; artist = a;
            if (self != null) self.update();
        });
    }

    static void control(String what) {
        main.post(() -> {
            if (external) {
                if ("stop".equals(what)) { playing = false; external = false; if (self != null) self.stopSelf(); return; }
                playing = "resume".equals(what);
                if (self != null) self.update();
                return;
            }
            switch (what) {
                case "pause":
                    if (!playing) return;
                    playing = false;
                    if (tts != null) tts.stop();
                    break;
                case "resume":
                    if (playing || items.isEmpty()) return;
                    playing = true;
                    runWhenReady(() -> speakFrom(cur));
                    break;
                case "stop":
                    playing = false;
                    items.clear(); cur = 0;
                    if (tts != null) tts.stop();
                    if (self != null) self.stopSelf();
                    return;
            }
            if (self != null) self.update();
        });
    }

    static void setRate(float r) {
        main.post(() -> {
            rate = r;
            if (tts == null) return;
            tts.setSpeechRate(rate);
            if (playing) speakFrom(cur);
        });
    }

    static void withTts(Context ctx, Consumer<TextToSpeech> fn) {
        main.post(() -> {
            ensureTts(ctx.getApplicationContext());
            runWhenReady(() -> fn.accept(tts));
        });
    }

    /* ---------------- máy đọc ---------------- */
    private static void ensureTts(Context ctx) {
        if (tts != null) return;
        tts = new TextToSpeech(ctx, (status) -> {
            ttsReady = status == TextToSpeech.SUCCESS;
            if (!ttsReady) { emit("error", "Máy chưa có bộ đọc văn bản (Text-to-speech)"); return; }
            tts.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { main.post(() -> onStarted(id)); }
                @Override public void onDone(String id) { main.post(() -> onFinished(id)); }
                @Override public void onError(String id) { main.post(() -> onFinished(id)); }
                @Override public void onStop(String id, boolean interrupted) { }
            });
            applyVoice(true);
            List<Runnable> todo = new ArrayList<>(whenReady);
            whenReady.clear();
            for (Runnable r : todo) r.run();
        });
    }

    private static void runWhenReady(Runnable r) {
        if (tts != null && ttsReady) r.run(); else whenReady.add(r);
    }

    private static void applyVoice(boolean force) {
        if (tts == null || !force) return;
        Voice pick = null;
        try {
            if (tts.getVoices() != null) {
                for (Voice v : tts.getVoices()) {
                    if (!voiceName.isEmpty() && v.getName().equals(voiceName)) { pick = v; break; }
                }
            }
        } catch (Exception ignored) { }
        if (pick != null) tts.setVoice(pick);
        else tts.setLanguage(new Locale("vi", "VN"));
    }

    private static void say(Item it, int mode) {
        Bundle p = new Bundle();
        tts.speak(it.text, mode, p, it.id);
    }

    private static void speakFrom(int index) {
        if (tts == null) return;
        tts.stop();
        cur = Math.max(0, Math.min(index, items.size()));
        for (int k = cur; k < items.size(); k++) say(items.get(k), k == cur ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD);
        if (cur >= items.size()) finished();
    }

    private static int indexOf(String id) {
        for (int k = Math.max(0, cur - 2); k < items.size(); k++) if (items.get(k).id.equals(id)) return k;
        for (int k = 0; k < items.size(); k++) if (items.get(k).id.equals(id)) return k;
        return -1;
    }

    private static void onStarted(String id) {
        int k = indexOf(id);
        if (k < 0 || !playing) return;
        cur = k;
        JSObject o = new JSObject();
        o.put("id", id);
        o.put("left", items.size() - k - 1);
        emit("start", o);
        // Bỏ bớt các câu đã đọc xa (giữ máy nhẹ)
        if (cur > 200) { items.subList(0, cur - 50).clear(); cur = 50; }
    }

    private static void onFinished(String id) {
        int k = indexOf(id);
        if (k < 0 || !playing) return;
        JSObject o = new JSObject();
        o.put("id", id);
        o.put("left", items.size() - k - 1);
        emit("done", o);
        if (k == items.size() - 1) { cur = items.size(); finished(); }
    }

    private static void finished() {
        JSObject o = new JSObject();
        emit("end", o);
    }

    private static void emit(String event, String message) {
        JSObject o = new JSObject();
        o.put("message", message);
        emit(event, o);
    }

    private static void emit(String event, JSObject o) {
        if (TreeSpeechPlugin.instance != null) TreeSpeechPlugin.instance.emit(event, o);
    }

    /* ---------------- dịch vụ nền ---------------- */
    @Override
    public void onCreate() {
        super.onCreate();
        self = this;
        ensureTts(getApplicationContext());
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Đọc to", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        session = new MediaSession(this, "TreeEbook");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { control("resume"); emitControl("play"); }
            @Override public void onPause() { control("pause"); emitControl("pause"); }
            @Override public void onStop() { emitControl("stop"); control("stop"); }
        });
        session.setActive(true);
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "TreeEbook:doc-to");
        wake.setReferenceCounted(false);
    }

    private static void emitControl(String action) {
        JSObject o = new JSObject();
        o.put("action", action);
        emit("control", o);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String a = intent != null ? intent.getAction() : null;
        if ("pause".equals(a)) { control("pause"); emitControl("pause"); }
        else if ("resume".equals(a)) { control("resume"); emitControl("play"); }
        else if ("stop".equals(a)) { emitControl("stop"); control("stop"); return START_NOT_STICKY; }
        Notification n = build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTI_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(NOTI_ID, n);
        update();
        return START_NOT_STICKY;
    }

    private PendingIntent action(String a, int code) {
        Intent i = new Intent(this, SpeechService.class).setAction(a);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification build() {
        Intent open = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat_tree)
                .setContentTitle(title)
                .setContentText(artist)
                .setContentIntent(openPi)
                .setOngoing(playing)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setDeleteIntent(action("stop", 3));
        if (playing) b.addAction(new Notification.Action.Builder(null, "Tạm dừng", action("pause", 1)).build());
        else b.addAction(new Notification.Action.Builder(null, "Đọc tiếp", action("resume", 2)).build());
        b.addAction(new Notification.Action.Builder(null, "Dừng", action("stop", 3)).build());
        b.setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1));
        return b.build();
    }

    void update() {
        if (session == null) return;
        long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP;
        session.setPlaybackState(new PlaybackState.Builder()
                .setActions(actions)
                .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, PlaybackState.PLAYBACK_POSITION_UNKNOWN, rate)
                .build());
        android.media.MediaMetadata.Builder md = new android.media.MediaMetadata.Builder()
                .putString(android.media.MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(android.media.MediaMetadata.METADATA_KEY_ARTIST, artist);
        session.setMetadata(md.build());
        if (playing) { if (!wake.isHeld()) wake.acquire(6 * 60 * 60 * 1000L); }
        else if (wake.isHeld()) wake.release();
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.notify(NOTI_ID, build());
    }

    @Override
    public void onDestroy() {
        self = null;
        if (wake != null && wake.isHeld()) wake.release();
        if (session != null) session.release();
        stopForeground(true);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
