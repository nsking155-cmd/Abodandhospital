package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.ui.components.HospitalWebView
import com.example.ui.screens.EndingSummaryScreen
import com.example.ui.screens.EndingsArchiveScreen
import com.example.ui.screens.MainMenuScreen
import com.example.ui.screens.PauseOverlay
import com.example.ui.screens.SettingsScreen
import com.example.ui.theme.HospitalNightmareTheme
import com.example.viewmodel.GameViewModel
import com.example.viewmodel.ScreenRoute

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()

    // Immersive horror viewport
    val controller = WindowCompat.getInsetsController(window, window.decorView)
    controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    controller.hide(WindowInsetsCompat.Type.systemBars())

    setContent {
      HospitalNightmareTheme {
        val vm: GameViewModel = viewModel()
        val state by vm.uiState.collectAsStateWithLifecycle()

        Box(modifier = Modifier.fillMaxSize()) {
          // Keep WebView alive while playing or paused so 3D world state stays intact
          if (state.isGameSessionActive) {
            HospitalWebView(
              modifier = Modifier.fillMaxSize(),
              pendingCommand = state.pendingCommand,
              onCommandConsumed = vm::consumeCommand,
              onSaveCheckpoint = vm::onCheckpointSavedFromJs,
              onEndingReached = vm::onEndingReachedFromJs,
              onGamePaused = vm::pauseGame,
              onRequestContinue = {
                if (state.checkpoint != null) vm.continueSavedGame() else vm.startNewGame()
              }
            )
          }

          when (state.screen) {
            ScreenRoute.MENU -> {
              MainMenuScreen(
                state = state,
                onSelectDifficulty = vm::selectDifficulty,
                onPlayNew = vm::startNewGame,
                onContinue = vm::continueSavedGame,
                onSettings = { vm.openSettings(fromPause = false) },
                onEndings = vm::openEndingsArchive,
                onExit = { finish() }
              )
            }

            ScreenRoute.PLAYING -> {
              BackHandler { vm.pauseGame() }
            }

            ScreenRoute.PAUSED -> {
              PauseOverlay(
                onResume = vm::resumeGame,
                onSaveNow = vm::requestSaveNow,
                onSettings = { vm.openSettings(fromPause = true) },
                onQuitMenu = vm::backToMenu
              )
            }

            ScreenRoute.SETTINGS -> {
              SettingsScreen(
                settings = state.settings,
                onUpdate = vm::updateSettings,
                onBack = vm::closeSettings
              )
            }

            ScreenRoute.ENDINGS -> {
              EndingsArchiveScreen(
                state = state,
                onBack = vm::backToMenu
              )
            }

            ScreenRoute.ENDING_SUMMARY -> {
              EndingSummaryScreen(
                endingId = state.lastEndingId ?: "A",
                elapsedSec = state.lastEndingElapsedSec,
                onReturnMenu = vm::backToMenu
              )
            }
          }
        }
      }
    }
  }
}
