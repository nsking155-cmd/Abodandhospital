package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.GameSettings
import com.example.ui.theme.AbyssBlack
import com.example.ui.theme.ArterialCrimson
import com.example.ui.theme.BoneWhite
import com.example.ui.theme.ElevatedWard
import com.example.ui.theme.FogGray
import com.example.ui.theme.HairlineBorder
import com.example.ui.theme.MortuarySlate
import com.example.ui.theme.RustAmber
import com.example.ui.theme.SurgicalTeal
import com.example.viewmodel.GameUiState

@Composable
fun SettingsScreen(
  settings: GameSettings,
  onUpdate: (GameSettings) -> Unit,
  onBack: () -> Unit
) {
  BackHandler { onBack() }

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(AbyssBlack.copy(alpha = 0.96f))
      .windowInsetsPadding(WindowInsets.safeDrawing),
    contentAlignment = Alignment.TopCenter
  ) {
    Column(
      modifier = Modifier
        .widthIn(max = 560.dp)
        .fillMaxSize()
        .verticalScroll(rememberScrollState())
        .padding(20.dp),
      verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = onBack, modifier = Modifier.testTag("settings_back_button")) {
          Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = BoneWhite)
        }
        Spacer(modifier = Modifier.width(8.dp))
        Text("GRAPHICS & CONTROLS", style = MaterialTheme.typography.headlineMedium, color = BoneWhite)
      }

      Card(
        colors = CardDefaults.cardColors(containerColor = MortuarySlate),
        border = BorderStroke(1.dp, HairlineBorder),
        shape = RoundedCornerShape(12.dp)
      ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
          Text("3D GRAPHICS QUALITY", style = MaterialTheme.typography.labelMedium, color = SurgicalTeal)
          Text(
            "Adjusts real-time flashlight shadows, render resolution, and volumetric dust particles.",
            style = MaterialTheme.typography.bodyMedium,
            color = FogGray
          )
          Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf("low" to "Low", "medium" to "Med", "high" to "High", "ultra" to "Ultra").forEach { (q, label) ->
              val sel = settings.quality == q
              FilterChip(
                selected = sel,
                onClick = { onUpdate(settings.copy(quality = q)) },
                label = { Text(label, style = MaterialTheme.typography.labelMedium) },
                modifier = Modifier.weight(1f).testTag("quality_$q"),
                colors = FilterChipDefaults.filterChipColors(
                  selectedContainerColor = SurgicalTeal.copy(alpha = 0.24f),
                  selectedLabelColor = BoneWhite,
                  containerColor = ElevatedWard,
                  labelColor = FogGray
                )
              )
            }
          }
        }
      }

      Card(
        colors = CardDefaults.cardColors(containerColor = MortuarySlate),
        border = BorderStroke(1.dp, HairlineBorder),
        shape = RoundedCornerShape(12.dp)
      ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
          Text("CAMERA SENSITIVITY (${String.format("%.1fx", settings.sensitivity)})", style = MaterialTheme.typography.labelMedium, color = SurgicalTeal)
          Slider(
            value = settings.sensitivity,
            onValueChange = { onUpdate(settings.copy(sensitivity = it)) },
            valueRange = 0.4f..2.2f,
            colors = SliderDefaults.colors(thumbColor = SurgicalTeal, activeTrackColor = SurgicalTeal)
          )

          Text("MASTER AUDIO VOLUME (${(settings.volume * 100).toInt()}%)", style = MaterialTheme.typography.labelMedium, color = SurgicalTeal)
          Slider(
            value = settings.volume,
            onValueChange = { onUpdate(settings.copy(volume = it)) },
            valueRange = 0f..1f,
            colors = SliderDefaults.colors(thumbColor = SurgicalTeal, activeTrackColor = SurgicalTeal)
          )

          Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Column {
              Text("Invert Camera Y-Axis", style = MaterialTheme.typography.titleMedium, color = BoneWhite)
              Text("Reverses vertical swipe & mouse look", style = MaterialTheme.typography.bodyMedium, color = FogGray)
            }
            Switch(
              checked = settings.invertY,
              onCheckedChange = { onUpdate(settings.copy(invertY = it)) },
              colors = SwitchDefaults.colors(checkedThumbColor = AbyssBlack, checkedTrackColor = SurgicalTeal)
            )
          }
        }
      }

      Card(
        colors = CardDefaults.cardColors(containerColor = MortuarySlate),
        border = BorderStroke(1.dp, HairlineBorder),
        shape = RoundedCornerShape(12.dp)
      ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
          Text("CONTROLS GUIDE", style = MaterialTheme.typography.labelMedium, color = RustAmber)
          Text("Mobile: Left Joystick to move • Right screen swipe to look • USE button to open doors, drawers, lockers & puzzles.", style = MaterialTheme.typography.bodyMedium, color = FogGray)
          Text("Desktop: Click screen for Mouse Look • WASD Move • Shift Sprint • C Crouch • F Flashlight • E Interact • Esc Pause.", style = MaterialTheme.typography.bodyMedium, color = FogGray)
        }
      }
    }
  }
}

@Composable
fun PauseOverlay(
  onResume: () -> Unit,
  onSaveNow: () -> Unit,
  onSettings: () -> Unit,
  onQuitMenu: () -> Unit
) {
  BackHandler { onResume() }

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(AbyssBlack.copy(alpha = 0.82f))
      .windowInsetsPadding(WindowInsets.safeDrawing),
    contentAlignment = Alignment.Center
  ) {
    Card(
      modifier = Modifier.widthIn(max = 380.dp).fillMaxWidth().padding(24.dp),
      colors = CardDefaults.cardColors(containerColor = MortuarySlate),
      border = BorderStroke(1.dp, HairlineBorder),
      shape = RoundedCornerShape(14.dp)
    ) {
      Column(
        modifier = Modifier.padding(22.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp)
      ) {
        Text(stringResource(R.string.pause_title), style = MaterialTheme.typography.headlineMedium, color = BoneWhite)
        Spacer(modifier = Modifier.height(4.dp))

        Button(
          onClick = onResume,
          modifier = Modifier.fillMaxWidth().height(50.dp).testTag("resume_button"),
          colors = ButtonDefaults.buttonColors(containerColor = SurgicalTeal, contentColor = AbyssBlack)
        ) {
          Icon(Icons.Default.PlayArrow, contentDescription = null)
          Spacer(modifier = Modifier.width(6.dp))
          Text(stringResource(R.string.pause_resume), style = MaterialTheme.typography.titleMedium)
        }

        OutlinedButton(
          onClick = {
            onSaveNow()
            onResume()
          },
          modifier = Modifier.fillMaxWidth().height(50.dp).testTag("pause_save_button"),
          border = BorderStroke(1.dp, SurgicalTeal),
          colors = ButtonDefaults.outlinedButtonColors(contentColor = BoneWhite)
        ) {
          Icon(Icons.Default.Save, contentDescription = null, tint = SurgicalTeal)
          Spacer(modifier = Modifier.width(8.dp))
          Text(stringResource(R.string.pause_save), style = MaterialTheme.typography.titleMedium)
        }

        OutlinedButton(
          onClick = onSettings,
          modifier = Modifier.fillMaxWidth().height(50.dp).testTag("pause_settings_button"),
          border = BorderStroke(1.dp, HairlineBorder),
          colors = ButtonDefaults.outlinedButtonColors(contentColor = BoneWhite)
        ) {
          Icon(Icons.Default.Settings, contentDescription = null, tint = FogGray)
          Spacer(modifier = Modifier.width(8.dp))
          Text("SETTINGS", style = MaterialTheme.typography.titleMedium)
        }

        OutlinedButton(
          onClick = onQuitMenu,
          modifier = Modifier.fillMaxWidth().height(48.dp).testTag("quit_menu_button"),
          border = BorderStroke(1.dp, ArterialCrimson.copy(alpha = 0.65f)),
          colors = ButtonDefaults.outlinedButtonColors(contentColor = ArterialCrimson)
        ) {
          Text(stringResource(R.string.pause_quit), style = MaterialTheme.typography.titleMedium)
        }
      }
    }
  }
}

@Composable
fun EndingsArchiveScreen(
  state: GameUiState,
  onBack: () -> Unit
) {
  BackHandler { onBack() }

  val endingsMeta = listOf(
    Triple("A", "ENDING A: MIDNIGHT ESCAPE", "Restore Emergency Power in the Basement Boiler Room, unlock the Floor 2 Quarantine Vault (0427) for the Master Keycard, and escape through the Ground Floor Main Lobby Gate."),
    Triple("B", "ENDING B: BENEATH THE ROT", "Crouch into the Secret Ventilation Duct in the Basement Boiler Room, claim the Rusted Crowbar in Dr. Vane's Sub-Lab, and pry open the Sub-Basement Drainage Hatch."),
    Triple("C", "ENDING C: PURGE THE WARD", "Unlock the Floor 1 Secret Safe Room (419) to obtain the Containment Override Key, trigger the Incinerator Protocol in the Basement, and escape via the Floor 2 Rooftop Exit.")
  )

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(AbyssBlack)
      .windowInsetsPadding(WindowInsets.safeDrawing),
    contentAlignment = Alignment.TopCenter
  ) {
    Column(
      modifier = Modifier
        .widthIn(max = 560.dp)
        .fillMaxSize()
        .verticalScroll(rememberScrollState())
        .padding(20.dp),
      verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
      Row(verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = onBack, modifier = Modifier.testTag("endings_back_button")) {
          Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = BoneWhite)
        }
        Spacer(modifier = Modifier.width(8.dp))
        Column {
          Text("ENDINGS ARCHIVE", style = MaterialTheme.typography.headlineMedium, color = BoneWhite)
          val best = state.bestEscapeSec
          Text(
            text = if (best != null) "Fastest Escape: ${best / 60}m ${best % 60}s" else "No Escapes Recorded Yet",
            style = MaterialTheme.typography.labelMedium,
            color = RustAmber
          )
        }
      }

      endingsMeta.forEach { (id, title, desc) ->
        val unlocked = state.unlockedEndings.contains(id)
        Card(
          colors = CardDefaults.cardColors(containerColor = MortuarySlate),
          border = BorderStroke(1.dp, if (unlocked) SurgicalTeal else HairlineBorder),
          shape = RoundedCornerShape(12.dp)
        ) {
          Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.Top) {
            Icon(
              imageVector = if (unlocked) Icons.Default.CheckCircle else Icons.Default.Lock,
              contentDescription = null,
              tint = if (unlocked) SurgicalTeal else FogGray
            )
            Spacer(modifier = Modifier.width(12.dp))
            Column {
              Text(title, style = MaterialTheme.typography.titleMedium, color = if (unlocked) SurgicalTeal else BoneWhite)
              Spacer(modifier = Modifier.height(4.dp))
              Text(
                text = if (unlocked) desc else "Classified — Discover this escape route inside the hospital.",
                style = MaterialTheme.typography.bodyMedium,
                color = FogGray
              )
            }
          }
        }
      }
    }
  }
}

@Composable
fun EndingSummaryScreen(
  endingId: String,
  elapsedSec: Int,
  onReturnMenu: () -> Unit
) {
  BackHandler { onReturnMenu() }

  val (title, story) = when (endingId) {
    "B" -> "BENEATH THE ROT" to "You pried open the rusted drainage hatch and crawled through freezing underground tunnels into the pine forest beyond the hospital perimeter. Behind you, sirens never came—only the faint scraping of shears in the dark."
    "C" -> "PURGE THE WARD" to "Klaxons wailed as the Containment Incinerator flooded the lower wards with purifying fire. Reaching the Floor 2 Rooftop Helipad, you watched smoke rise over the midnight ruins—the Surgeon's nightmare finally ended."
    else -> "MIDNIGHT ESCAPE" to "Power surged back into the main lobby shutters just as heavy footsteps echoed down the corridor. Sliding beneath the steel gate with the Master Keycard, you stumbled out into the cold midnight fog alive."
  }

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(AbyssBlack)
      .windowInsetsPadding(WindowInsets.safeDrawing),
    contentAlignment = Alignment.Center
  ) {
    Card(
      modifier = Modifier.widthIn(max = 440.dp).fillMaxWidth().padding(24.dp),
      colors = CardDefaults.cardColors(containerColor = MortuarySlate),
      border = BorderStroke(1.dp, SurgicalTeal),
      shape = RoundedCornerShape(16.dp)
    ) {
      Column(
        modifier = Modifier.padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp)
      ) {
        Text("YOU SURVIVED", style = MaterialTheme.typography.labelMedium, color = SurgicalTeal)
        Text(title, style = MaterialTheme.typography.headlineMedium, color = BoneWhite)
        Text(
          text = "Escape Time: ${elapsedSec / 60}m ${elapsedSec % 60}s",
          style = MaterialTheme.typography.labelMedium,
          color = RustAmber
        )
        Text(story, style = MaterialTheme.typography.bodyLarge, color = FogGray)
        Spacer(modifier = Modifier.height(8.dp))
        Button(
          onClick = onReturnMenu,
          modifier = Modifier.fillMaxWidth().height(50.dp).testTag("ending_menu_button"),
          colors = ButtonDefaults.buttonColors(containerColor = SurgicalTeal, contentColor = AbyssBlack)
        ) {
          Text("RETURN TO MAIN MENU", style = MaterialTheme.typography.titleMedium)
        }
      }
    }
  }
}
