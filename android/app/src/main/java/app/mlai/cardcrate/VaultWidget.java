package app.mlai.cardcrate;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.webkit.JavascriptInterface;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public final class VaultWidget extends AppWidgetProvider {
  // The launcher shows a timestamped snapshot. No codes, brands or disk cache.
  private static String total = "Open vault";
  private static String detail = "Balance hidden";

  public static final class Bridge {
    private final Context app;
    public Bridge(Context context) { app = context.getApplicationContext(); }

    @JavascriptInterface
    public void refresh(String balance, int count) {
      synchronized (VaultWidget.class) {
        boolean share = balance != null && !balance.isEmpty() && balance.length() <= 32;
        total = share ? balance : "Open vault";
        detail = share ? Math.max(0,count) + " due in 7 days · " +
          new SimpleDateFormat("d MMM, HH:mm", Locale.getDefault()).format(new Date()) : "Balance hidden";
        AppWidgetManager manager = AppWidgetManager.getInstance(app);
        if (manager != null) render(app, manager, manager.getAppWidgetIds(new ComponentName(app,VaultWidget.class)));
      }
    }
  }

  @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    render(context,manager,ids);
  }

  private static synchronized void render(Context context, AppWidgetManager manager, int[] ids) {
    if (ids.length == 0) return;
    RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.vault_widget);
    views.setTextViewText(R.id.crate_total,total);
    views.setTextViewText(R.id.crate_due,detail);
    views.setOnClickPendingIntent(R.id.crate_panel,PendingIntent.getActivity(context,0,
      new Intent(context,MainActivity.class),PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
    manager.updateAppWidget(ids,views);
  }
}
