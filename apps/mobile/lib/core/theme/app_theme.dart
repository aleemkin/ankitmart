import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'app_colors.dart';

const headingFont = 'Fraunces';
const brandFont = 'Montserrat';

/// Prices and counts don't jump as digits change.
const tabular = [FontFeature.tabularFigures()];

/// The Material theme made from one set of colours.
ThemeData buildTheme(AppColors c) {
  final scheme = ColorScheme.fromSeed(seedColor: c.primary).copyWith(
    primary: c.primary,
    onPrimary: c.onPrimary,
    secondary: c.primary,
    onSecondary: c.onPrimary,
    secondaryContainer: c.soft,
    onSecondaryContainer: c.onSoft,
    surface: c.card,
    onSurface: c.ink,
    onSurfaceVariant: c.ink2,
    surfaceTint: Colors.transparent,
    outline: c.ink3,
    outlineVariant: c.border,
    error: c.danger,
    primaryContainer: c.soft,
    onPrimaryContainer: c.onSoft,
    tertiary: c.accent,
    onTertiary: c.onAccent,
    // The seed's own greys have a tint of the primary colour that clashes with some looks.
    surfaceContainerLowest: c.card,
    surfaceContainerLow: c.card,
    surfaceContainer: c.card,
    surfaceContainerHigh: c.card,
    surfaceContainerHighest: c.tile,
    inverseSurface: c.ink,
    onInverseSurface: c.card,
    inversePrimary: c.accent,
  );
  final base = ThemeData(
    colorScheme: scheme,
    fontFamily: 'PlusJakartaSans',
    scaffoldBackgroundColor: c.background,
    extensions: [c],
  );
  final text = base.textTheme.apply(bodyColor: c.ink, displayColor: c.ink);
  const shape = RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(14)));
  const label = TextStyle(fontFamily: 'PlusJakartaSans', fontWeight: FontWeight.w700, fontSize: 15);
  WidgetStateProperty<T> selected<T>(T on, T off) =>
      WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? on : off);
  OutlineInputBorder field(Color color, [double width = 1]) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(14),
    borderSide: BorderSide(color: color, width: width),
  );

  return base.copyWith(
    textTheme: text.copyWith(
      headlineSmall: text.headlineSmall?.copyWith(
        fontFamily: headingFont,
        fontWeight: FontWeight.w600,
      ),
      titleLarge: text.titleLarge?.copyWith(fontWeight: FontWeight.w700, fontSize: 19),
      titleMedium: text.titleMedium?.copyWith(fontWeight: FontWeight.w700),
      bodySmall: text.bodySmall?.copyWith(color: c.ink3),
    ),
    appBarTheme: AppBarTheme(
      backgroundColor: c.background,
      foregroundColor: c.ink,
      elevation: 0,
      scrolledUnderElevation: 0.5,
      centerTitle: false,
      systemOverlayStyle: SystemUiOverlayStyle.dark,
      titleTextStyle: TextStyle(
        fontFamily: headingFont,
        fontWeight: FontWeight.w600,
        fontSize: 21,
        color: c.ink,
      ),
    ),
    cardTheme: CardThemeData(
      color: c.card,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: c.border),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(64, 50),
        shape: shape,
        textStyle: label,
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(64, 48),
        shape: shape,
        side: BorderSide(color: c.border),
        backgroundColor: c.card,
        textStyle: label,
      ),
    ),
    textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(textStyle: label)),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: c.card,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      border: field(c.border),
      enabledBorder: field(c.border),
      focusedBorder: field(c.primary, 2),
      errorBorder: field(c.danger),
      focusedErrorBorder: field(c.danger, 2),
      errorMaxLines: 3,
    ),
    dividerTheme: DividerThemeData(color: c.border, space: 1, thickness: 1),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: c.background,
      showDragHandle: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: c.card,
      elevation: 0,
      indicatorColor: c.soft,
      iconTheme: selected(IconThemeData(color: c.onSoft), IconThemeData(color: c.ink3)),
      labelTextStyle: selected(
        label.copyWith(fontSize: 12, color: c.primary),
        label.copyWith(fontSize: 12, fontWeight: FontWeight.w600, color: c.ink3),
      ),
    ),
    chipTheme: ChipThemeData(
      backgroundColor: c.card,
      selectedColor: c.soft,
      checkmarkColor: c.onSoft,
      side: WidgetStateBorderSide.resolveWith(
        (s) => BorderSide(color: s.contains(WidgetState.selected) ? c.primary : c.border),
      ),
      shape: const StadiumBorder(),
      labelStyle: label.copyWith(
        fontSize: 13.5,
        fontWeight: FontWeight.w600,
        color: WidgetStateColor.resolveWith(
          (s) => s.contains(WidgetState.selected) ? c.onSoft : c.ink,
        ),
      ),
    ),
    switchTheme: SwitchThemeData(
      thumbColor: selected(c.onPrimary, c.ink3),
      trackColor: selected(c.primary, c.tile),
      trackOutlineColor: selected(c.primary, c.ink3),
    ),
    radioTheme: RadioThemeData(fillColor: selected(c.primary, c.ink3)),
    checkboxTheme: CheckboxThemeData(
      checkColor: WidgetStatePropertyAll(c.onPrimary),
      side: BorderSide(color: c.ink3, width: 1.5),
    ),
    progressIndicatorTheme: ProgressIndicatorThemeData(
      color: c.primary,
      linearTrackColor: c.border,
      refreshBackgroundColor: c.card,
    ),
    badgeTheme: BadgeThemeData(backgroundColor: c.accent, textColor: c.onAccent),
    dialogTheme: DialogThemeData(
      backgroundColor: c.card,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      contentTextStyle: text.bodyMedium?.copyWith(color: c.ink2, height: 1.45),
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: c.ink,
      actionTextColor: c.accent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
    ),
  );
}
