package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val HorrorColorScheme = darkColorScheme(
  primary = SurgicalTeal,
  onPrimary = AbyssBlack,
  primaryContainer = MutedTeal,
  onPrimaryContainer = BoneWhite,
  secondary = RustAmber,
  onSecondary = AbyssBlack,
  error = ArterialCrimson,
  onError = BoneWhite,
  background = AbyssBlack,
  onBackground = BoneWhite,
  surface = MortuarySlate,
  onSurface = BoneWhite,
  surfaceVariant = ElevatedWard,
  onSurfaceVariant = FogGray,
  outline = HairlineBorder
)

@Composable
fun HospitalNightmareTheme(content: @Composable () -> Unit) {
  MaterialTheme(
    colorScheme = HorrorColorScheme,
    typography = HospitalTypography,
    content = content
  )
}
