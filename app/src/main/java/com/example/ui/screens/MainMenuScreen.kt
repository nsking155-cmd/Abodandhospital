package com.example.ui.screens

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ExitToApp
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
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
fun MainMenuScreen(
  state: GameUiState,
  onSelectDifficulty: (String) -> Unit,
  onPlayNew: () -> Unit,
  onContinue: () -> Unit,
  onSettings: () -> Unit,
  onEndings: () -> Unit,
  onExit: () -> Unit
) {
  val flickerAnim = rememberInfiniteTransition(label = "flicker")
  val flickerAlpha by flickerAnim.animateFloat(
    initialValue = 0.72f,
    targetValue = 1.0f,
    animationSpec = infiniteRepeatable(tween(1850), RepeatMode.Reverse),
    label = "flickerAlpha"
  )

  Box(modifier = Modifier.fillMaxSize().background(AbyssBlack)) {
    Image(
      painter = painterResource(id = R.drawable.img_menu_backdrop_1796547365787),
      contentDescription = "Abandoned midnight hospital corridor",
      contentScale = ContentScale.Crop,
      modifier = Modifier.fillMaxSize().alpha(0.62f * flickerAlpha)
    )

    // Cinematic dark gradient vignette
    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(
          Brush.verticalGradient(
            colors = listOf(
              AbyssBlack.copy(alpha = 0.85f),
              AbyssBlack.copy(alpha = 0.42f),
              AbyssBlack.copy(alpha = 0.94f)
            )
          )
        )
    )

    Column(
      modifier = Modifier
        .fillMaxSize()
        .windowInsetsPadding(WindowInsets.safeDrawing)
        .verticalScroll(rememberScrollState())
        .padding(horizontal = 24.dp, vertical = 20.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.SpaceBetween
    ) {
      Column(
        modifier = Modifier.widthIn(max = 520.dp).fillMaxWidth(),
        horizontalAlignment = Alignment.Start
      ) {
        Surface(
          color = ArterialCrimson.copy(alpha = 0.22f),
          border = BorderStroke(1.dp, ArterialCrimson.copy(alpha = 0.6f)),
          shape = RoundedCornerShape(6.dp)
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
            verticalAlignment = Alignment.CenterVertically
          ) {
            Icon(
              imageVector = Icons.Default.Warning,
              contentDescription = null,
              tint = ArterialCrimson,
              modifier = Modifier.size(14.dp)
            )
            Spacer(modifier = Modifier.width(6.dp))
            Text(
              text = "WARD 04 • QUARANTINE BREACH • 00:00",
              style = MaterialTheme.typography.labelMedium,
              color = BoneWhite
            )
          }
        }

        Spacer(modifier = Modifier.height(14.dp))

        Text(
          text = stringResource(R.string.game_title_main),
          style = MaterialTheme.typography.displayLarge,
          color = BoneWhite
        )
        Text(
          text = stringResource(R.string.game_title_sub),
          style = MaterialTheme.typography.headlineMedium.copy(
            letterSpacing = 7.sp,
            fontWeight = FontWeight.Bold
          ),
          color = ArterialCrimson
        )
        Spacer(modifier = Modifier.height(8.dp))
        Text(
          text = "13 Departments • 3 Floors • AI Surgeon • 3 Escape Endings",
          style = MaterialTheme.typography.bodyMedium,
          color = FogGray
        )
      }

      Spacer(modifier = Modifier.height(24.dp))

      Column(
        modifier = Modifier.widthIn(max = 520.dp).fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(12.dp)
      ) {
        // Difficulty Selector
        Text(
          text = "DIFFICULTY",
          style = MaterialTheme.typography.labelMedium,
          color = SurgicalTeal
        )
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          listOf("story" to "Story", "survival" to "Survival", "nightmare" to "Nightmare").forEach { (id, label) ->
            val selected = state.selectedDifficulty == id
            FilterChip(
              selected = selected,
              onClick = { onSelectDifficulty(id) },
              label = { Text(label, style = MaterialTheme.typography.labelMedium) },
              modifier = Modifier.weight(1f).testTag("difficulty_$id"),
              colors = FilterChipDefaults.filterChipColors(
                selectedContainerColor = if (id == "nightmare") ArterialCrimson.copy(alpha = 0.35f) else SurgicalTeal.copy(alpha = 0.22f),
                selectedLabelColor = BoneWhite,
                containerColor = MortuarySlate.copy(alpha = 0.85f),
                labelColor = FogGray
              ),
              border = FilterChipDefaults.filterChipBorder(
                enabled = true,
                selected = selected,
                borderColor = HairlineBorder,
                selectedBorderColor = if (id == "nightmare") ArterialCrimson else SurgicalTeal
              )
            )
          }
        }

        Spacer(modifier = Modifier.height(4.dp))

        // PLAY NEW GAME
        Button(
          onClick = onPlayNew,
          modifier = Modifier.fillMaxWidth().height(56.dp).testTag("play_button"),
          shape = RoundedCornerShape(10.dp),
          colors = ButtonDefaults.buttonColors(
            containerColor = ArterialCrimson,
            contentColor = BoneWhite
          )
        ) {
          Icon(Icons.Default.PlayArrow, contentDescription = null)
          Spacer(modifier = Modifier.width(8.dp))
          Text(
            text = stringResource(R.string.menu_play),
            style = MaterialTheme.typography.titleMedium
          )
        }

        // CONTINUE CHECKPOINT
        val cp = state.checkpoint
        OutlinedButton(
          onClick = onContinue,
          enabled = cp != null,
          modifier = Modifier.fillMaxWidth().height(60.dp).testTag("continue_button"),
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.dp, if (cp != null) SurgicalTeal else HairlineBorder),
          colors = ButtonDefaults.outlinedButtonColors(
            containerColor = MortuarySlate.copy(alpha = 0.88f),
            contentColor = BoneWhite,
            disabledContentColor = FogGray.copy(alpha = 0.45f)
          )
        ) {
          Icon(
            Icons.Default.Bookmark,
            contentDescription = null,
            tint = if (cp != null) SurgicalTeal else FogGray.copy(alpha = 0.4f)
          )
          Spacer(modifier = Modifier.width(10.dp))
          Column(horizontalAlignment = Alignment.Start, modifier = Modifier.weight(1f)) {
            Text(
              text = stringResource(R.string.menu_continue),
              style = MaterialTheme.typography.titleMedium
            )
            Text(
              text = if (cp != null) {
                "Floor ${cp.floor} • ${cp.saveName} • HP ${cp.health} • ${cp.keysCount} Keys"
              } else {
                "No checkpoint saved yet"
              },
              style = MaterialTheme.typography.labelMedium,
              color = if (cp != null) RustAmber else FogGray.copy(alpha = 0.5f)
            )
          }
        }

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          OutlinedButton(
            onClick = onSettings,
            modifier = Modifier.weight(1f).height(52.dp).testTag("settings_button"),
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, HairlineBorder),
            colors = ButtonDefaults.outlinedButtonColors(
              containerColor = ElevatedWard.copy(alpha = 0.85f),
              contentColor = BoneWhite
            )
          ) {
            Icon(Icons.Default.Settings, contentDescription = null, tint = SurgicalTeal, modifier = Modifier.size(18.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text("SETTINGS", style = MaterialTheme.typography.labelMedium)
          }

          OutlinedButton(
            onClick = onEndings,
            modifier = Modifier.weight(1f).height(52.dp).testTag("endings_button"),
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, HairlineBorder),
            colors = ButtonDefaults.outlinedButtonColors(
              containerColor = ElevatedWard.copy(alpha = 0.85f),
              contentColor = BoneWhite
            )
          ) {
            Icon(Icons.Default.FolderOpen, contentDescription = null, tint = RustAmber, modifier = Modifier.size(18.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text("ENDINGS (${state.unlockedEndings.size}/3)", style = MaterialTheme.typography.labelMedium)
          }
        }

        OutlinedButton(
          onClick = onExit,
          modifier = Modifier.fillMaxWidth().height(48.dp).testTag("exit_button"),
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.dp, Color.Transparent),
          colors = ButtonDefaults.outlinedButtonColors(contentColor = FogGray)
        ) {
          Icon(Icons.AutoMirrored.Filled.ExitToApp, contentDescription = null, modifier = Modifier.size(18.dp))
          Spacer(modifier = Modifier.width(8.dp))
          Text(stringResource(R.string.menu_exit), style = MaterialTheme.typography.labelMedium)
        }
      }
    }
  }
}
