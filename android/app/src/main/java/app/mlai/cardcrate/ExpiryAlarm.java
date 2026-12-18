package app.mlai.cardcrate;

import android.app.*;
import android.content.*;
import android.os.Build;
import android.webkit.JavascriptInterface;
import java.time.*;
import java.util.Iterator;
import org.json.JSONObject;

// One inexact wakeup at a time. Only date/count pairs leave the WebView.
public final class ExpiryAlarm extends BroadcastReceiver {
  static final int PERMISSION = 4250;
  private static final String CHANNEL="voucher_expiry_v1";
  private static final String STORE="expiry_counts";
  private static NotificationManager manager(Context c) {
    NotificationManager m=c.getSystemService(NotificationManager.class);
    if (m.getNotificationChannel(CHANNEL)==null) {
      NotificationChannel channel=new NotificationChannel(CHANNEL,"Voucher expiry",NotificationManager.IMPORTANCE_DEFAULT);
      android.net.Uri chime=android.net.Uri.parse("android.resource://"+c.getPackageName()+"/raw/crate_expiry");
      channel.setSound(chime,new android.media.AudioAttributes.Builder()
          .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION)
          .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
      m.createNotificationChannel(channel);
    }
    return m;
  }
  private static boolean enabled(Context c) {
    NotificationManager m=manager(c);
    return m.areNotificationsEnabled() && m.getNotificationChannel(CHANNEL).getImportance()!=NotificationManager.IMPORTANCE_NONE;
  }
  private static boolean show(Context c,int count) {
    if(!enabled(c))return false;
    boolean test=count==0;
    Intent launch=new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
    PendingIntent tap=PendingIntent.getActivity(c,42,launch,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    Notification n=new Notification.Builder(c,CHANNEL)
        .setSmallIcon(android.R.drawable.ic_dialog_info)
        .setContentTitle(test?"Card Crate · Test":"Card Crate · Expiry reminder")
        .setContentText(test?"Reminders are ready.":count+(count==1?" voucher needs":" vouchers need")+" attention. Open your shelf.")
        .setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(tap).setAutoCancel(true).build();
    try {manager(c).notify(test?4252:4251,n);return true;}catch(SecurityException e){return false;}
  }
  public static final class Bridge {
    private final MainActivity activity;
    Bridge(MainActivity a){activity=a;manager(a);}
    @JavascriptInterface public boolean allowed(){return enabled(activity);}
    @JavascriptInterface public void request(){
      activity.runOnUiThread(()->{
        if(Build.VERSION.SDK_INT>=33 && activity.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
            !=android.content.pm.PackageManager.PERMISSION_GRANTED){
          activity.requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},PERMISSION);
        }else activity.alertPermissionResult();
      });
    }
    @JavascriptInterface public void settings(){activity.runOnUiThread(()->ReleaseJob.settings(activity,CHANNEL));}
    @JavascriptInterface public boolean test(){return show(activity,0);}
    @JavascriptInterface public void schedule(String raw,int from,int to){
      if(raw==null||raw.length()>1000000||from<0||from>23||to<0||to>23)return;
      try {
        JSONObject input=new JSONObject(raw),plan=new JSONObject();
        for(Iterator<String> it=input.keys();it.hasNext();){
          String day=it.next();
          if(day.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}") && input.optInt(day)>0)
            plan.put(LocalDate.parse(day).toString(),input.optInt(day));
        }
        activity.runOnUiThread(()->{
          activity.getSharedPreferences(STORE,0).edit().putString("days",plan.toString())
              .putInt("from",from).putInt("to",to).apply();
          refresh(activity);
        });
      }catch(Exception badPlan){/* Keep last valid plan. */}
    }
  }
  @Override public void onReceive(Context c,Intent intent){refresh(c);}
  private static boolean quiet(int h,int from,int to){
    return from<to?h>=from&&h<to:from>to&&(h>=from||h<to);
  }
  static void refresh(Context c) {
    SharedPreferences p=c.getSharedPreferences(STORE,0);
    AlarmManager alarms=c.getSystemService(AlarmManager.class);
    PendingIntent wake=PendingIntent.getBroadcast(c,4251,new Intent(c,ExpiryAlarm.class),PendingIntent.FLAG_IMMUTABLE);
    alarms.cancel(wake);
    if(!enabled(c))return;
    JSONObject plan;
    try{plan=new JSONObject(p.getString("days","{}"));}catch(Exception e){return;}
    if(plan.length()==0){manager(c).cancel(4251);return;}
    ZonedDateTime now=ZonedDateTime.now();
    LocalDate today=now.toLocalDate();
    int from=p.getInt("from",0),to=p.getInt("to",0);
    long next=Long.MAX_VALUE;
    for(Iterator<String> it=plan.keys();it.hasNext();){
      String key=it.next();
      LocalDate day=LocalDate.parse(key);
      if(day.isBefore(today)||key.equals(p.getString("sent","")))continue;
      int hour=9;
      if(quiet(hour,from,to))hour=to;
      ZonedDateTime when=day.atTime(hour,0).atZone(now.getZone());
      if(!when.isAfter(now)){
        if(quiet(now.getHour(),from,to)){
          when=day.atTime(to,0).atZone(now.getZone());
          if(!when.isAfter(now))continue;
        }else{
          if(show(c,plan.optInt(key)))p.edit().putString("sent",key).apply();
          continue;
        }
      }
      next=Math.min(next,when.toInstant().toEpochMilli());
    }
    if(next!=Long.MAX_VALUE)alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,wake);
  }
}
