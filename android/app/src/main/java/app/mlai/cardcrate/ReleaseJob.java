package app.mlai.cardcrate;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.net.Uri;
import android.provider.Settings;
import java.net.*;
import java.io.*;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.*;

/** Checks public release metadata only. Never reads the vault or downloads an APK. */
public final class ReleaseJob extends JobService {
  private static final String CHANNEL="app_updates_v1";
  static final String ACTION="app.mlai.cardcrate.APP_UPDATES";
  private static final int ID=4290;
  private static final AtomicBoolean pending=new AtomicBoolean();
  static SharedPreferences prefs(Context c){return c.getSharedPreferences(CHANNEL,0);}
  private static NotificationManager manager(Context c){
    NotificationManager m=c.getSystemService(NotificationManager.class);
    if(m.getNotificationChannel(CHANNEL)==null)
      m.createNotificationChannel(new NotificationChannel(CHANNEL,"App updates",NotificationManager.IMPORTANCE_DEFAULT));
    return m;
  }
  static boolean enabled(Context c){return prefs(c).getBoolean("enabled",true);}
  static boolean allowed(Context c){
    NotificationManager m=manager(c);
    return m.areNotificationsEnabled() && m.getNotificationChannel(CHANNEL).getImportance()!=NotificationManager.IMPORTANCE_NONE;
  }
  static void configure(Context c,boolean on){
    prefs(c).edit().putBoolean("enabled",on).apply();
    if(!on){
      manager(c).cancel(ID);
      prefs(c).edit().remove("sent").remove("available").remove("checked").apply();
    }
    schedule(c);
  }
  static void settings(Activity a,String channel){
    NotificationManager m=a.getSystemService(NotificationManager.class);
    Intent i=new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,a.getPackageName());
    if(m.areNotificationsEnabled())i.setAction(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
        .putExtra(Settings.EXTRA_CHANNEL_ID,channel==null?CHANNEL:channel);
    try{a.startActivity(i);}catch(ActivityNotFoundException ignored){}
  }
  static void schedule(Context c){
    JobScheduler js=c.getSystemService(JobScheduler.class);
    if(!enabled(c)){js.cancel(ID);return;}
    long interval=3600000L;
    try {
      JobInfo job=js.getPendingJob(ID);
      if(!allowed(c))js.cancel(ID);
      else if(job==null || job.getIntervalMillis()!=interval)
        js.schedule(new JobInfo.Builder(ID,new ComponentName(c,ReleaseJob.class))
          .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(interval).setPersisted(true).build());
    }catch(RuntimeException ignored){ /* Foreground check still works. */ }
    refresh(c);
  }
  static String available(Context c){
    if(!enabled(c))return "";
    String tag=prefs(c).getString("available","");
    try {
      return newer(tag,c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionName)?tag:"";
    }catch(Exception ignored){return "";}
  }
  static void refresh(Context c){
    if(!enabled(c))return;
    SharedPreferences p=prefs(c);
    long age=System.currentTimeMillis()-p.getLong("checked",0);
    boolean unsent=!available(c).isEmpty() && !available(c).equals(p.getString("sent","")) && allowed(c);
    if(age<0 || age>=15*60000L || unsent){
      Context app=c.getApplicationContext();
      new Thread(()->check(app),"release-check").start();
    }
  }
  private static boolean newer(String tag,String installed){
    if(!tag.matches("v?[0-9]+[.][0-9]+[.][0-9]+"))return false;
    String[] a=tag.replaceFirst("^v","").split("[.]"),b=installed.split("[-]")[0].split("[.]");
    for(int i=0;i<3;i++){
      int x=Integer.parseInt(a[i]),y=Integer.parseInt(b[i]);
      if(x!=y)return x>y;
    }
    return false;
  }
  private static boolean check(Context c){
    if(!pending.compareAndSet(false,true))return true;
    HttpURLConnection conn=null;
    try{
      if(!enabled(c))return true;
      conn=(HttpURLConnection)new URL("https://api.github.com/repos/theknownzone/Gift-Craft/releases/latest").openConnection();
      conn.setUseCaches(false);
      conn.setRequestProperty("User-Agent","CardCrate-Android");
      conn.setConnectTimeout(12000);conn.setReadTimeout(15000);
      conn.setRequestProperty("Accept","application/vnd.github+json");
      if(conn.getResponseCode()!=200)return false;
      StringBuilder raw=new StringBuilder();
      try(BufferedReader in=new BufferedReader(new InputStreamReader(conn.getInputStream(),"UTF-8"))){
        for(String line;(line=in.readLine())!=null;)raw.append(line);
      }
      JSONObject release=new JSONObject(raw.toString());
      String tag=release.getString("tag_name");
      String installed=c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionName;
      if(release.optBoolean("draft")||release.optBoolean("prerelease"))return true;
      JSONArray assets=release.getJSONArray("assets");
      boolean apk=false;
      for(int i=0;i<assets.length();i++){
        JSONObject asset=assets.getJSONObject(i);
        if(asset.optString("name").endsWith(".apk")&&asset.optLong("size")>0)apk=true;
      }
      SharedPreferences p=prefs(c);
      if(!enabled(c)||Thread.currentThread().isInterrupted())return true;
      boolean ready=apk && newer(tag,installed);
      p.edit().putString("available",ready?tag:"").apply();
      if(!ready)manager(c).cancel(ID);
      else if(apk && !tag.equals(p.getString("sent","")) && allowed(c) && enabled(c) && !Thread.currentThread().isInterrupted()){
        Intent open=new Intent(c,MainActivity.class).setAction(ACTION)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap=PendingIntent.getActivity(c,ID,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        manager(c).notify(ID,new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle("Card Crate "+tag+" is available").setContentText("Tap to review and update.")
            .setAutoCancel(true).setContentIntent(tap).build());
        p.edit().putString("sent",tag).apply();
      }
      if(apk)p.edit().putLong("checked",System.currentTimeMillis()).apply();
      return true;
    }catch(Exception ignored){return false;}
    finally{if(conn!=null)conn.disconnect();pending.set(false);}
  }
  static void test(Activity a){
    if(!allowed(a)){settings(a,null);return;}
    manager(a).notify(ID+1,new Notification.Builder(a,CHANNEL)
        .setSmallIcon(android.R.drawable.stat_sys_download_done)
        .setContentTitle("Card Crate · Test notification")
        .setContentText("Update alerts are working on this phone.")
        .setTimeoutAfter(30000).setAutoCancel(true).build());
  }
  private Thread task;
  @Override public boolean onStartJob(JobParameters params){
    task=new Thread(()->{
      boolean ok=check(this);
      if(!Thread.currentThread().isInterrupted())jobFinished(params,!ok);
    },"release-job");
    task.start();return true;
  }
  @Override public boolean onStopJob(JobParameters params){if(task!=null)task.interrupt();return true;}
}
