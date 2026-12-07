package com.example.data

import android.content.Context
import org.json.JSONObject

data class GameSettings(
  val quality: String = "high", // low | medium | high | ultra
  val sensitivity: Float = 1.0f,
  val volume: Float = 0.85f,
  val invertY: Boolean = false
) {
  fun toJson(): String {
    return JSONObject()
      .put("quality", quality)
      .put("sensitivity", sensitivity.toDouble())
      .put("volume", volume.toDouble())
      .put("invertY", invertY)
      .toString()
  }
}

data class CheckpointSummary(
  val rawJson: String,
  val saveName: String,
  val floor: Int,
  val difficulty: String,
  val health: Int,
  val elapsedSec: Int,
  val keysCount: Int
)

class GameStorage(context: Context) {
  private val prefs = context.getSharedPreferences("hospital_nightmare_prefs", Context.MODE_PRIVATE)

  fun loadSettings(): GameSettings {
    return GameSettings(
      quality = prefs.getString("quality", "high") ?: "high",
      sensitivity = prefs.getFloat("sensitivity", 1.0f),
      volume = prefs.getFloat("volume", 0.85f),
      invertY = prefs.getBoolean("invertY", false)
    )
  }

  fun saveSettings(s: GameSettings) {
    prefs.edit()
      .putString("quality", s.quality)
      .putFloat("sensitivity", s.sensitivity)
      .putFloat("volume", s.volume)
      .putBoolean("invertY", s.invertY)
      .apply()
  }

  fun saveCheckpoint(rawJson: String) {
    prefs.edit().putString("checkpoint_json", rawJson).apply()
  }

  fun loadCheckpoint(): CheckpointSummary? {
    val raw = prefs.getString("checkpoint_json", null) ?: return null
    return try {
      val obj = JSONObject(raw)
      CheckpointSummary(
        rawJson = raw,
        saveName = obj.optString("saveName", "Checkpoint"),
        floor = obj.optInt("floor", 1),
        difficulty = obj.optString("difficulty", "survival"),
        health = obj.optInt("health", 100),
        elapsedSec = obj.optInt("elapsedSec", 0),
        keysCount = obj.optJSONArray("keys")?.length() ?: 0
      )
    } catch (_: Exception) {
      null
    }
  }

  fun recordEnding(endingId: String, elapsedSec: Int) {
    val unlocked = prefs.getStringSet("unlocked_endings", emptySet())?.toMutableSet() ?: mutableSetOf()
    unlocked.add(endingId)
    val prevBest = prefs.getInt("best_time_sec", Int.MAX_VALUE)
    val best = minOf(prevBest, elapsedSec)
    prefs.edit()
      .putStringSet("unlocked_endings", unlocked)
      .putInt("best_time_sec", best)
      .apply()
  }

  fun getUnlockedEndings(): Set<String> {
    return prefs.getStringSet("unlocked_endings", emptySet()) ?: emptySet()
  }

  fun getBestEscapeSec(): Int? {
    val v = prefs.getInt("best_time_sec", -1)
    return if (v >= 0 && v < Int.MAX_VALUE) v else null
  }
}
