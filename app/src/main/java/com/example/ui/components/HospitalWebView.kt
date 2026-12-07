package com.example.ui.components

import android.annotation.SuppressLint
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import com.example.viewmodel.PendingEngineCommand
import org.json.JSONObject

class HospitalJsBridge(
  private val onSaveCheckpoint: (String) -> Unit,
  private val onEndingReached: (String, Int) -> Unit,
  private val onGamePaused: () -> Unit,
  private val onRequestContinue: () -> Unit
) {
  private val mainHandler = Handler(Looper.getMainLooper())

  @JavascriptInterface
  fun onSaveCheckpoint(json: String) {
    mainHandler.post { onSaveCheckpoint.invoke(json) }
  }

  @JavascriptInterface
  fun onEndingReached(endingId: String, elapsedSec: Int) {
    mainHandler.post { onEndingReached.invoke(endingId, elapsedSec) }
  }

  @JavascriptInterface
  fun onGamePaused() {
    mainHandler.post { onGamePaused.invoke() }
  }

  @JavascriptInterface
  fun onRequestContinue() {
    mainHandler.post { onRequestContinue.invoke() }
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun HospitalWebView(
  modifier: Modifier = Modifier,
  pendingCommand: PendingEngineCommand?,
  onCommandConsumed: () -> Unit,
  onSaveCheckpoint: (String) -> Unit,
  onEndingReached: (String, Int) -> Unit,
  onGamePaused: () -> Unit,
  onRequestContinue: () -> Unit
) {
  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  var pageLoaded by remember { mutableStateOf(false) }

  val bridge = remember {
    HospitalJsBridge(
      onSaveCheckpoint = onSaveCheckpoint,
      onEndingReached = onEndingReached,
      onGamePaused = onGamePaused,
      onRequestContinue = onRequestContinue
    )
  }

  AndroidView(
    modifier = modifier,
    factory = { ctx ->
      WebView(ctx).apply {
        layoutParams = ViewGroup.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.MATCH_PARENT
        )
        setLayerType(View.LAYER_TYPE_HARDWARE, null)
        setBackgroundColor(0xFF030607.toInt())
        settings.apply {
          javaScriptEnabled = true
          domStorageEnabled = true
          allowFileAccess = true
          allowContentAccess = true
          mediaPlaybackRequiresUserGesture = false
          cacheMode = WebSettings.LOAD_DEFAULT
        }
        webChromeClient = WebChromeClient()
        webViewClient = object : WebViewClient() {
          override fun onPageFinished(view: WebView?, url: String?) {
            pageLoaded = true
          }
        }
        addJavascriptInterface(bridge, "HospitalBridge")
        loadUrl("file:///android_asset/index.html")
        webViewRef = this
      }
    }
  )

  LaunchedEffect(pageLoaded, pendingCommand) {
    val wv = webViewRef ?: return@LaunchedEffect
    if (!pageLoaded || pendingCommand == null) return@LaunchedEffect

    val js = when (pendingCommand) {
      is PendingEngineCommand.StartNew -> {
        val diff = JSONObject.quote(pendingCommand.difficulty)
        val cfg = JSONObject.quote(pendingCommand.settingsJson)
        "window.GameAPI && window.GameAPI.startNew($diff, $cfg);"
      }
      is PendingEngineCommand.LoadCheckpoint -> {
        val save = JSONObject.quote(pendingCommand.saveJson)
        val cfg = JSONObject.quote(pendingCommand.settingsJson)
        "window.GameAPI && window.GameAPI.loadCheckpoint($save, $cfg);"
      }
      is PendingEngineCommand.ApplySettings -> {
        val cfg = JSONObject.quote(pendingCommand.settingsJson)
        "window.GameAPI && window.GameAPI.applySettings($cfg);"
      }
      is PendingEngineCommand.SetPaused -> {
        "window.GameAPI && window.GameAPI.setPaused(${pendingCommand.paused});"
      }
      PendingEngineCommand.SaveNow -> {
        "window.GameAPI && window.GameAPI.saveNow();"
      }
    }
    wv.evaluateJavascript(js, null)
    onCommandConsumed()
  }

  DisposableEffect(Unit) {
    onDispose {
      webViewRef?.destroy()
    }
  }
}
