package app.mlai.cardcrate;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;

/**
 * Release downloads run natively: a WebView cannot hand a blob: URL to the
 * package installer, so the page asks this bridge instead and gets byte-accurate
 * progress back through three page globals.
 *
 * The SHA-256 from GitHub's release asset is checked before the file is offered
 * to the installer. Signing identity is Android's own check, and the user still
 * confirms the install in the system dialog; nothing is installed silently.
 */
public class UpdateBridge {

  private final Activity activity;
  private final WebView web;
  private volatile boolean cancelled;
  private volatile Thread worker;
  private volatile HttpURLConnection active;
  private volatile File verifiedApk;
  @JavascriptInterface public void installReady(){
    File apk=verifiedApk;
    if(apk!=null && apk.isFile())activity.runOnUiThread(()->install(apk));
    else activity.runOnUiThread(()->android.widget.Toast.makeText(activity,"Download the update again",android.widget.Toast.LENGTH_SHORT).show());
  }
  @JavascriptInterface public boolean takeOpen(){return ((MainActivity)activity).takeUpdates();}
  @JavascriptInterface public String latestTag(){return ReleaseJob.available(activity);}
  @JavascriptInterface public void refreshRelease(){ReleaseJob.refresh(activity);}
  @JavascriptInterface public void testAlert(){activity.runOnUiThread(()->ReleaseJob.test(activity));}
  @JavascriptInterface public boolean alertsEnabled(){return ReleaseJob.enabled(activity);}
  @JavascriptInterface public boolean alertsAllowed(){return ReleaseJob.allowed(activity);}
  @JavascriptInterface public void setAlerts(boolean on){
    activity.runOnUiThread(()->ReleaseJob.configure(activity,on));
  }
  @JavascriptInterface public void alertSettings(){activity.runOnUiThread(()->ReleaseJob.settings(activity,null));}
  @JavascriptInterface public void requestAlerts(){
    activity.runOnUiThread(()->{
      if(Build.VERSION.SDK_INT>=33 && activity.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
            !=android.content.pm.PackageManager.PERMISSION_GRANTED)
        activity.requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},ExpiryAlarm.PERMISSION);
      else ReleaseJob.settings(activity,null);
    });
  }

  UpdateBridge(Activity activity, WebView web) {
    this.activity = activity;
    this.web = web;
  }

  @JavascriptInterface
  public synchronized void download(String url, String digest, String name) {
    cancel();
    verifiedApk=null;
    cancelled = false;
    worker = new Thread(() -> {
      File[] stale=new File(activity.getCacheDir(),"updates").listFiles();
      if(stale!=null)for(File item:stale)if(item.lastModified()<System.currentTimeMillis()-86400000L)item.delete();
      run(url,digest,name);
    },"update-download");
    worker.start();
  }

  @JavascriptInterface
  public synchronized void cancel() {
    cancelled = true;
    HttpURLConnection old=active;
    active=null;
    if(old!=null)new Thread(old::disconnect,"stop-download").start();
    Thread running = worker;
    if (running != null) {
      running.interrupt();
      worker = null;
    }
  }

  private void run(String url, String digest, String name) {
    HttpURLConnection connection = null;
    File target = null;
    try {
      String file = name == null || name.isEmpty() ? "CardCrate-release.apk" : name.replaceAll("[^A-Za-z0-9._-]", "_");
      File dir = new File(activity.getCacheDir(), "updates");
      if (!dir.exists() && !dir.mkdirs()) {
        fail("Cannot create the download folder");
        return;
      }
      if(!url.startsWith("https://github.com/theknownzone/Gift-Craft/releases/download/") || !file.endsWith(".apk"))
        throw new java.io.IOException("Invalid release link");
      target = File.createTempFile("release-", ".apk", dir);

      connection = (HttpURLConnection) new URL(url).openConnection();
      synchronized(this){
        if(worker!=Thread.currentThread())return;
        active=connection;
      }
      connection.setRequestProperty("Accept-Encoding","identity");
      connection.setInstanceFollowRedirects(true);
      connection.setConnectTimeout(15000);
      connection.setReadTimeout(30000);
      connection.setRequestProperty("Accept", "application/octet-stream");
      int code = connection.getResponseCode();
      if (code < 200 || code >= 300) {
        fail("GitHub answered " + code);
        return;
      }
      long total = connection.getContentLengthLong();

      MessageDigest sha = MessageDigest.getInstance("SHA-256");
      long received = 0;
      long lastPost = 0;
      byte[] buffer = new byte[64 * 1024];
      try (InputStream in = connection.getInputStream();
          FileOutputStream out = new FileOutputStream(target)) {
        int read;
        while ((read = in.read(buffer)) != -1) {
          if (cancelled || worker!=Thread.currentThread()) {
            out.close();
            //noinspection ResultOfMethodCallIgnored
            target.delete();
            return;
          }
          out.write(buffer, 0, read);
          sha.update(buffer, 0, read);
          received += read;
          long now = System.currentTimeMillis();
          if (now - lastPost > 80) {
            lastPost = now;
            progress(received, total > 0 ? total : 0);
          }
        }
      }
      progress(received, total > 0 ? total : received);

      String expected = normalize(digest);
      if (expected != null) {
        String actual = hex(sha.digest());
        if (!expected.equalsIgnoreCase(actual)) {
          //noinspection ResultOfMethodCallIgnored
          target.delete();
          fail("Checksum mismatch: the file does not match the published digest");
          return;
        }
      }

      if(received==0 || (total>0 && received!=total))throw new java.io.IOException("Incomplete download. Retry.");
      if(worker!=Thread.currentThread())return;
      verifiedApk=target;
      install(target);
      target=null;
    } catch (Exception error) {
      if (target != null && cancelled) {
        //noinspection ResultOfMethodCallIgnored
        target.delete();
      }
      fail(error.getMessage() == null ? "Download failed" : error.getMessage());
    } finally {
      if(target!=null)target.delete();
      synchronized(this){if(worker==Thread.currentThread())active=null;}
      if (connection != null) {
        connection.disconnect();
      }
    }
  }

  private void install(File apk) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
        && !activity.getPackageManager().canRequestPackageInstalls()) {
      script("window.__ccUpdateDone&&window.__ccUpdateDone()");
      activity.runOnUiThread(() -> {
        try {
          Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
              Uri.parse("package:" + activity.getPackageName()));
          activity.startActivity(settings);
        } catch (ActivityNotFoundException ignored) {
          // Nothing else to offer; the message above already explains the step.
        }
      });
      return;
    }
    Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".updates", apk);
    Intent intent = new Intent(Intent.ACTION_VIEW);
    intent.setDataAndType(uri, "application/vnd.android.package-archive");
    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    Thread owner=Thread.currentThread();
    activity.runOnUiThread(() -> {
      if(owner!=worker && owner!=android.os.Looper.getMainLooper().getThread())return;
      try {
        activity.startActivity(intent);
        script("window.__ccUpdateDone&&window.__ccUpdateDone()");
      } catch (ActivityNotFoundException missing) {
        script("window.__ccUpdateFailed&&window.__ccUpdateFailed(" + quote(
            "This device has no package installer") + ")");
      }
    });
  }

  private static String normalize(String digest) {
    if (digest == null) {
      return null;
    }
    String value = digest.trim().toLowerCase(Locale.ROOT);
    int colon = value.indexOf(':');
    if (colon >= 0) {
      String algorithm = value.substring(0, colon);
      if (!"sha256".equals(algorithm)) {
        return null;
      }
      value = value.substring(colon + 1);
    }
    return value.isEmpty() ? null : value;
  }

  private static String hex(byte[] bytes) {
    StringBuilder out = new StringBuilder(bytes.length * 2);
    for (byte b : bytes) {
      out.append(String.format(Locale.ROOT, "%02x", b));
    }
    return out.toString();
  }

  private static String quote(String text) {
    StringBuilder out = new StringBuilder(text.length() + 2).append('"');
    for (int i = 0; i < text.length(); i++) {
      char c = text.charAt(i);
      switch (c) {
        case '"': out.append("\\\""); break;
        case '\\': out.append("\\\\"); break;
        case '\n': out.append("\\n"); break;
        case '\r': out.append("\\r"); break;
        default:
          if (c < 0x20) {
            out.append(String.format(Locale.ROOT, "\\u%04x", (int) c));
          } else {
            out.append(c);
          }
      }
    }
    return out.append('"').toString();
  }

  private void progress(long received, long total) {
    script("window.__ccUpdateProgress&&window.__ccUpdateProgress(" + received + "," + total + ")");
  }

  private void fail(String message) {
    script("window.__ccUpdateFailed&&window.__ccUpdateFailed(" + quote(message) + ")");
  }

  private void script(String code) {
    Thread owner=Thread.currentThread();
    web.post(() -> {
      if(owner!=android.os.Looper.getMainLooper().getThread() && owner!=worker)return;
      if (web.getUrl() != null) {
        web.evaluateJavascript(code, null);
      }
    });
  }
}
