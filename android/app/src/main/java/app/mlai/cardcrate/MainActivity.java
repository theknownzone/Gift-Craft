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
  private ValueCallback<Uri[]> fileCallback;
  private static final int REQ_FILE = 4201;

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
    web.addJavascriptInterface(new UpdateBridge(this, web), "CardCrateUpdates");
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
          fileCallback.onReceiveValue(null);
        }
        fileCallback = callback;
        Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        String[] accept = params.getAcceptTypes();
        String type = "*/*";
        if (accept != null && accept.length > 0 && accept[0] != null && accept[0].contains("/")) {
          type = accept[0].split(",")[0].trim();
        }
        intent.setType(type);
        if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
          intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        }
        try {
          startActivityForResult(Intent.createChooser(intent, "Choose a file"), REQ_FILE);
        } catch (ActivityNotFoundException missing) {
          fileCallback = null;
          return false;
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
      web.restoreState(state);
    }
  }

  void alertPermissionResult(){
    web.evaluateJavascript("window.dispatchEvent(new Event('crate-permission'))",null);
  }

  @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
    super.onRequestPermissionsResult(code,permissions,results);
    if(code==ExpiryAlarm.PERMISSION)alertPermissionResult();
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
      if (fileCallback != null) {
        fileCallback.onReceiveValue(uris);
        fileCallback = null;
      }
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
