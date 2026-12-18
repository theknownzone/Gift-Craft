package app.mlai.cardcrate;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;

/**
 * Thin native shell: the whole wallet is the bundled web build, served from
 * https://appassets.androidplatform.net so it gets a secure origin (IndexedDB,
 * clipboard, WebAudio all behave exactly as in the browser).
 */
public class MainActivity extends Activity {

  private static final String HOST = "appassets.androidplatform.net";
  private static final String START_URL = "https://" + HOST + "/index.html";

  private WebView web;
  private UpdateBridge updates;
  private final android.content.SharedPreferences.OnSharedPreferenceChangeListener releaseListener=(prefs,key)->{
    if(("available".equals(key)||"enabled".equals(key)) && web!=null)
      web.evaluateJavascript("window.dispatchEvent(new Event('release-tag'))",null);
  };
  private volatile boolean openUpdates;
  boolean takeUpdates(){boolean result=openUpdates;openUpdates=false;return result;}
  @Override protected void onNewIntent(Intent intent){
    super.onNewIntent(intent);
    if(ReleaseJob.ACTION.equals(intent.getAction())){
      openUpdates=true;
      web.evaluateJavascript("window.dispatchEvent(new Event('crate-update-open'))",null);
    }
  }
  @Override protected void onResume(){
    super.onResume();
    ReleaseJob.prefs(this).registerOnSharedPreferenceChangeListener(releaseListener);
    ReleaseJob.schedule(this);
    ExpiryAlarm.refresh(this);
    if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('crate-resume'))",null);
  }
  @Override protected void onPause(){
    ReleaseJob.prefs(this).unregisterOnSharedPreferenceChangeListener(releaseListener);
    super.onPause();
  }
  @Override protected void onDestroy(){
    if(updates!=null)updates.cancel();
    super.onDestroy();
  }
  private ValueCallback<Uri[]> fileCallback;
  private static final int REQ_FILE = 4201;
  private static final int REQ_CAMERA = 4202;
  private java.io.File captureFile;
  private Uri captureUri;

  private void finishPick(Uri[] results) {
    ValueCallback<Uri[]> pending = fileCallback;
    fileCallback = null;
    if (pending != null) pending.onReceiveValue(results);
    web.evaluateJavascript("window.dispatchEvent(new Event('crate-picker-closed'))",null);
  }

  private void finishCapture(boolean ok) {
    if (captureUri != null) revokeUriPermission(captureUri,
        Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
    boolean valid = ok && captureFile != null && captureFile.length() > 0;
    if (!valid && captureFile != null) captureFile.delete();
    Uri output = captureUri;
    captureFile = null;
    captureUri = null;
    finishPick(valid ? new Uri[]{output} : null);
  }

  private void takePhoto() {
    try {
      java.io.File dir = new java.io.File(getCacheDir(), "captures");
      if (!dir.isDirectory() && !dir.mkdirs()) throw new java.io.IOException();
      captureFile = java.io.File.createTempFile("voucher-", ".jpg", dir);
      captureUri = androidx.core.content.FileProvider.getUriForFile(this,
          getPackageName()+".updates", captureFile);
      Intent camera = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
      camera.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, captureUri);
      camera.setClipData(android.content.ClipData.newRawUri("Voucher",captureUri));
      camera.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
      startActivityForResult(camera, REQ_CAMERA);
    } catch (java.io.IOException | RuntimeException unavailable) {
      finishCapture(false);
      android.widget.Toast.makeText(this, "Camera unavailable. Choose a screenshot instead.",
          android.widget.Toast.LENGTH_LONG).show();
    }
  }

  @SuppressLint("SetJavaScriptEnabled")
  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    setContentView(R.layout.activity_main);

    WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
        .setDomain(HOST)
        .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
        .build();

    web = findViewById(R.id.web);
    web.setVerticalScrollBarEnabled(false);
    web.setHorizontalScrollBarEnabled(false);
    web.setBackgroundColor(getColor(R.color.paper));
    java.io.File[] captures = new java.io.File(getCacheDir(),"captures").listFiles();
    if (captures != null) for (java.io.File f : captures) {
      if (f.lastModified() < System.currentTimeMillis()-3600000L) f.delete();
    }
    WebSettings settings = web.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setDatabaseEnabled(true);
    settings.setAllowFileAccess(false);
    settings.setAllowContentAccess(false);
    settings.setMediaPlaybackRequiresUserGesture(false);
    settings.setSupportZoom(false);
    settings.setBuiltInZoomControls(false);

    // Release downloads and installs run natively; see UpdateBridge.
    openUpdates=ReleaseJob.ACTION.equals(getIntent().getAction());
    updates=new UpdateBridge(this,web);
    web.addJavascriptInterface(new Object() {
      @android.webkit.JavascriptInterface public void tint(String color) {
        if (color == null || !color.matches("#[0-9a-fA-F]{6}|")) return;
        runOnUiThread(() -> {
          boolean reset = color.isEmpty();
          getWindow().setStatusBarColor(reset ? getColor(R.color.paper) : android.graphics.Color.parseColor(color));
          android.view.View decor = getWindow().getDecorView();
          int flags = decor.getSystemUiVisibility();
          int light = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
          decor.setSystemUiVisibility(reset ? flags | light : flags & ~light);
        });
      }
    }, "CrateChrome");
    web.addJavascriptInterface(updates, "CardCrateUpdates");
    web.addJavascriptInterface(new ExpiryAlarm.Bridge(this), "CrateAlerts");
    web.addJavascriptInterface(new ExportBridge(), "CrateExport");
    web.addJavascriptInterface(new VaultWidget.Bridge(this), "CrateWidget");

    // Screenshot, recording, TXT/CSV import and backup restore are all file
    // inputs; without a chooser they silently do nothing inside the APK.
    web.setWebChromeClient(new WebChromeClient() {
      @Override
      public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
          FileChooserParams params) {
        if (fileCallback != null) {
          callback.onReceiveValue(null);
          return true;
        }
        fileCallback = callback;
        Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        String[] accept = params.getAcceptTypes();
        String type = "*/*";
        if (accept != null && accept.length > 0 && accept[0] != null && accept[0].contains("/")) {
          type = accept[0].split(",")[0].trim();
        }
        if (params.isCaptureEnabled() && type.startsWith("image/")) {
          takePhoto();
          return true;
        }
        // Launch the system photo picker directly when available.
        if (android.os.Build.VERSION.SDK_INT>=33 && type.startsWith("image/")) {
          Intent photos=new Intent(android.provider.MediaStore.ACTION_PICK_IMAGES).setType(type);
          if(params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE)
            photos.putExtra(android.provider.MediaStore.EXTRA_PICK_IMAGES_MAX,
                Math.min(30,android.provider.MediaStore.getPickImagesMaxLimit()));
          try {startActivityForResult(photos,REQ_FILE);return true;}
          catch(ActivityNotFoundException | SecurityException fallback){ /* Documents below */ }
        }
        intent.setType(type);
        if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
          intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        }
        try {
          startActivityForResult(intent, REQ_FILE);
        } catch (ActivityNotFoundException missing) {
          finishPick(null);
          android.widget.Toast.makeText(MainActivity.this,"No file picker available",android.widget.Toast.LENGTH_SHORT).show();
          return true;
        }
        return true;
      }
    });

    web.setWebViewClient(new WebViewClient() {
      @Override
      public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        return loader.shouldInterceptRequest(request.getUrl());
      }

      @Override
      public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri url = request.getUrl();
        if (HOST.equals(url.getHost())) {
          return false;
        }
        // Release notes and the update source live outside the bundle; hand
        // those to the browser so the links are not dead taps in the APK.
        String scheme = url.getScheme();
        if ("https".equals(scheme) || "http".equals(scheme)) {
          try {
            startActivity(new Intent(Intent.ACTION_VIEW, url));
          } catch (ActivityNotFoundException missing) {
            return true;
          }
        }
        return true;
      }
    });

    if (state == null) {
      web.loadUrl(START_URL);
    } else {
      if (web.restoreState(state) == null) web.loadUrl(START_URL);
    }
  }

  void alertPermissionResult(){
    web.evaluateJavascript("window.dispatchEvent(new Event('crate-permission'))",null);
  }

  @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
    super.onRequestPermissionsResult(code,permissions,results);
    if(code==ExpiryAlarm.PERMISSION){ReleaseJob.schedule(this);ExpiryAlarm.refresh(this);alertPermissionResult();}
  }

  private static final int SAVE_FILE=4255;
  private String pendingFile;
  public final class ExportBridge {
    @android.webkit.JavascriptInterface public void save(String name,String body,String mime){
      runOnUiThread(()->{
        if(pendingFile!=null || body==null || name==null || !name.matches("card-crate-[a-z0-9.-]+")){
          exportResult(false);return;
        }
        pendingFile=body;
        Intent picker=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(mime).putExtra(Intent.EXTRA_TITLE,name);
        try{startActivityForResult(picker,SAVE_FILE);}
        catch(ActivityNotFoundException missing){pendingFile=null;exportResult(false);}
      });
    }
  }
  private void exportResult(boolean success){
    web.evaluateJavascript("window.dispatchEvent(new CustomEvent('crate-export',{detail:"+success+"}))",null);
  }

  @Override
  protected void onActivityResult(int requestCode, int resultCode, Intent data) {
    if(requestCode==SAVE_FILE){
      final String body=pendingFile;
      pendingFile=null;
      final Uri file=data==null?null:data.getData();
      if(resultCode!=RESULT_OK || file==null || body==null){exportResult(false);return;}
      new Thread(()->{
        try(java.io.OutputStream output=getContentResolver().openOutputStream(file,"wt")){
          if(output==null)throw new java.io.IOException("Unavailable destination");
          output.write(body.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        }catch(Exception error){runOnUiThread(()->exportResult(false));return;}
        runOnUiThread(()->exportResult(true));
      },"crate-export").start();
      return;
    }
    if (requestCode == REQ_CAMERA) {
      finishCapture(resultCode == RESULT_OK);
      return;
    }
    if (requestCode == REQ_FILE) {
      Uri[] uris = null;
      if (resultCode == RESULT_OK && data != null) {
        if (data.getClipData() != null) {
          int count = data.getClipData().getItemCount();
          uris = new Uri[count];
          for (int i = 0; i < count; i++) {
            uris[i] = data.getClipData().getItemAt(i).getUri();
          }
        } else if (data.getData() != null) {
          uris = new Uri[] { data.getData() };
        }
      }
      finishPick(uris);
      return;
    }
    super.onActivityResult(requestCode, resultCode, data);
  }

  @Override
  protected void onSaveInstanceState(Bundle outState) {
    super.onSaveInstanceState(outState);
    web.saveState(outState);
  }

  /**
   * Back closes an open sheet first (the web app listens for Escape), then walks
   * the in-app history, and only leaves the app when neither applies.
   */
  @Override
  public void onBackPressed() {
    web.evaluateJavascript(
        "(function(){var open=document.querySelector('[role=\"dialog\"],[aria-modal=\"true\"]');"
            + "if(open){window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return '1';}"
            + "return '0';})()",
        value -> web.postDelayed(() -> {
          if ("\"1\"".equals(value)) {
            web.evaluateJavascript(
                "document.querySelector('[role=\"dialog\"],[aria-modal=\"true\"]')?'1':'0'",
                stillOpen -> {
                  if ("\"1\"".equals(stillOpen)) {
                    if (web.canGoBack()) { web.goBack(); } else { MainActivity.super.onBackPressed(); }
                  }
                });
            return;
          }
          if (web.canGoBack()) {
            web.goBack();
          } else {
            MainActivity.super.onBackPressed();
          }
        }, 160));
  }
}
