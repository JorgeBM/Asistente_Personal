package com.jorgebm.asistente;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** Widget de pantalla de inicio: abrir Tempo o crear una tarea al instante. */
public class QuickWidgetProvider extends AppWidgetProvider {
    static final String ACTION_QUICK_ADD = "com.jorgebm.asistente.QUICK_ADD";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_quick);
            views.setOnClickPendingIntent(R.id.widget_open, launch(context, Intent.ACTION_MAIN, 0));
            views.setOnClickPendingIntent(R.id.widget_add, launch(context, ACTION_QUICK_ADD, 1));
            manager.updateAppWidget(id, views);
        }
    }

    private static PendingIntent launch(Context context, String action, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction(action);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(
            context, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
