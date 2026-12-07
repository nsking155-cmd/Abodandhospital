package com.example.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import com.example.data.CheckpointSummary
import com.example.data.GameSettings
import com.example.data.GameStorage
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

enum class ScreenRoute {
  MENU,
  PLAYING,
  PAUSED,
  SETTINGS,
  ENDINGS,
  ENDING_SUMMARY
}

sealed interface PendingEngineCommand {
  data class StartNew(val difficulty: String, val settingsJson: String) : PendingEngineCommand
  data class LoadCheckpoint(val saveJson: String, val settingsJson: String) : PendingEngineCommand
  data class ApplySettings(val settingsJson: String) : PendingEngineCommand
  data class SetPaused(val paused: Boolean) : PendingEngineCommand
  data object SaveNow : PendingEngineCommand
}

data class GameUiState(
  val screen: ScreenRoute = ScreenRoute.MENU,
  val returnToPauseFromSettings: Boolean = false,
  val selectedDifficulty: String = "survival",
  val settings: GameSettings = GameSettings(),
  val checkpoint: CheckpointSummary? = null,
  val unlockedEndings: Set<String> = emptySet(),
  val bestEscapeSec: Int? = null,
  val lastEndingId: String? = null,
  val lastEndingElapsedSec: Int = 0,
  val isGameSessionActive: Boolean = false,
  val pendingCommand: PendingEngineCommand? = null
)

class GameViewModel(application: Application) : AndroidViewModel(application) {
  private val storage = GameStorage(application.applicationContext)

  private val _uiState = MutableStateFlow(
    GameUiState(
      settings = storage.loadSettings(),
      checkpoint = storage.loadCheckpoint(),
      unlockedEndings = storage.getUnlockedEndings(),
      bestEscapeSec = storage.getBestEscapeSec()
    )
  )
  val uiState: StateFlow<GameUiState> = _uiState.asStateFlow()

  fun selectDifficulty(diff: String) {
    _uiState.update { it.copy(selectedDifficulty = diff) }
  }

  fun startNewGame() {
    val s = _uiState.value
    _uiState.update {
      it.copy(
        screen = ScreenRoute.PLAYING,
        isGameSessionActive = true,
        pendingCommand = PendingEngineCommand.StartNew(s.selectedDifficulty, s.settings.toJson())
      )
    }
  }

  fun continueSavedGame() {
    val cp = _uiState.value.checkpoint ?: return
    val s = _uiState.value.settings
    _uiState.update {
      it.copy(
        screen = ScreenRoute.PLAYING,
        isGameSessionActive = true,
        pendingCommand = PendingEngineCommand.LoadCheckpoint(cp.rawJson, s.toJson())
      )
    }
  }

  fun openSettings(fromPause: Boolean) {
    _uiState.update {
      it.copy(
        screen = ScreenRoute.SETTINGS,
        returnToPauseFromSettings = fromPause
      )
    }
  }

  fun closeSettings() {
    _uiState.update {
      it.copy(
        screen = if (it.returnToPauseFromSettings) ScreenRoute.PAUSED else ScreenRoute.MENU,
        returnToPauseFromSettings = false
      )
    }
  }

  fun updateSettings(newSettings: GameSettings) {
    storage.saveSettings(newSettings)
    _uiState.update {
      it.copy(
        settings = newSettings,
        pendingCommand = if (it.isGameSessionActive) {
          PendingEngineCommand.ApplySettings(newSettings.toJson())
        } else it.pendingCommand
      )
    }
  }

  fun openEndingsArchive() {
    _uiState.update { it.copy(screen = ScreenRoute.ENDINGS) }
  }

  fun backToMenu() {
    _uiState.update {
      it.copy(
        screen = ScreenRoute.MENU,
        isGameSessionActive = false,
        checkpoint = storage.loadCheckpoint()
      )
    }
  }

  fun pauseGame() {
    if (_uiState.value.screen != ScreenRoute.PLAYING) return
    _uiState.update {
      it.copy(
        screen = ScreenRoute.PAUSED,
        pendingCommand = PendingEngineCommand.SetPaused(true)
      )
    }
  }

  fun resumeGame() {
    _uiState.update {
      it.copy(
        screen = ScreenRoute.PLAYING,
        pendingCommand = PendingEngineCommand.SetPaused(false)
      )
    }
  }

  fun requestSaveNow() {
    _uiState.update { it.copy(pendingCommand = PendingEngineCommand.SaveNow) }
  }

  fun onCheckpointSavedFromJs(rawJson: String) {
    storage.saveCheckpoint(rawJson)
    _uiState.update { it.copy(checkpoint = storage.loadCheckpoint()) }
  }

  fun onEndingReachedFromJs(endingId: String, elapsedSec: Int) {
    storage.recordEnding(endingId, elapsedSec)
    _uiState.update {
      it.copy(
        screen = ScreenRoute.ENDING_SUMMARY,
        isGameSessionActive = false,
        lastEndingId = endingId,
        lastEndingElapsedSec = elapsedSec,
        unlockedEndings = storage.getUnlockedEndings(),
        bestEscapeSec = storage.getBestEscapeSec()
      )
    }
  }

  fun consumeCommand() {
    _uiState.update { it.copy(pendingCommand = null) }
  }
}
