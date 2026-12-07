package com.example.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.example.R

val CinzelDisplay = FontFamily(Font(R.font.cinzel, FontWeight.Normal))
val SpaceGroteskUi = FontFamily(Font(R.font.space_grotesk, FontWeight.Normal))
val JetBrainsMonoHud = FontFamily(Font(R.font.jetbrains_mono, FontWeight.Normal))

val HospitalTypography = Typography(
  displayLarge = TextStyle(
    fontFamily = CinzelDisplay,
    fontWeight = FontWeight.Bold,
    fontSize = 34.sp,
    lineHeight = 40.sp,
    letterSpacing = 3.sp
  ),
  headlineMedium = TextStyle(
    fontFamily = CinzelDisplay,
    fontWeight = FontWeight.SemiBold,
    fontSize = 24.sp,
    lineHeight = 30.sp,
    letterSpacing = 2.sp
  ),
  titleMedium = TextStyle(
    fontFamily = SpaceGroteskUi,
    fontWeight = FontWeight.Bold,
    fontSize = 16.sp,
    lineHeight = 22.sp,
    letterSpacing = 1.sp
  ),
  bodyLarge = TextStyle(
    fontFamily = SpaceGroteskUi,
    fontWeight = FontWeight.Normal,
    fontSize = 15.sp,
    lineHeight = 22.sp
  ),
  bodyMedium = TextStyle(
    fontFamily = SpaceGroteskUi,
    fontWeight = FontWeight.Normal,
    fontSize = 13.sp,
    lineHeight = 19.sp
  ),
  labelMedium = TextStyle(
    fontFamily = JetBrainsMonoHud,
    fontWeight = FontWeight.Medium,
    fontSize = 12.sp,
    lineHeight = 16.sp,
    letterSpacing = 1.sp
  )
)
