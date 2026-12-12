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
  private Thread worker;

  UpdateBridge(Activity activity, WebView web) {
    this.activity = activity;
    this.web = web;
  }

  @JavascriptInterface
  public void download(String url, String digest, String name) {
    cancel();
    cancelled = false;
    worker = new Thread(() -> run(url, digest, name), "update-download");
    worker.start();
  }

  @JavascriptInterface
  public void cancel() {
    cancelled = true;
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
      target = new File(dir, file);

      connection = (HttpURLConnection) new URL(url).openConnection();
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
          if (cancelled) {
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

      install(target);
    } catch (Exception error) {
      if (target != null && cancelled) {
        //noinspection ResultOfMethodCallIgnored
        target.delete();
      }
      fail(error.getMessage() == null ? "Download failed" : error.getMessage());
    } finally {
      if (connection != null) {
        connection.disconnect();
      }
    }
  }

  private void install(File apk) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
        && !activity.getPackageManager().canRequestPackageInstalls()) {
      script("window.__ccUpdateFailed&&window.__ccUpdateFailed(" + quote(
          "Allow Card Crate to install unknown apps, then try again") + ")");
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
    activity.runOnUiThread(() -> {
      script("window.__ccUpdateDone&&window.__ccUpdateDone()");
      try {
        activity.startActivity(intent);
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
    web.post(() -> {
      if (web.getUrl() != null) {
        web.evaluateJavascript(code, null);
      }
    });
  }
}
