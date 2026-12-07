package com.jorgebm.asistente;

import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Entrega a la web el texto compartido desde otras apps (menú Compartir de Android). */
@CapacitorPlugin(name = "ShareTarget")
public class ShareTargetPlugin extends Plugin {
    private static String pending = null;
    private static String pendingAction = null;

    /** Guarda el texto de un intent ACTION_SEND si lo trae. */
    static void capture(Intent intent) {
        if (intent == null) return;
        if (QuickWidgetProvider.ACTION_QUICK_ADD.equals(intent.getAction())) {
            pendingAction = "quick-add";
            intent.setAction(Intent.ACTION_MAIN);
            return;
        }
        if (!Intent.ACTION_SEND.equals(intent.getAction())) return;
        String text = intent.getStringExtra(Intent.EXTRA_TEXT);
        String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
        if (text == null || text.trim().isEmpty()) return;
        pending = (subject != null && !subject.trim().isEmpty() ? subject.trim() + "\n" : "") + text;
        intent.setAction(Intent.ACTION_MAIN); // no reprocesar al girar la pantalla
    }

    @PluginMethod
    public void getPending(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("text", pending);
        ret.put("action", pendingAction);
        pending = null;
        pendingAction = null;
        call.resolve(ret);
    }
}
