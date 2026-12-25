import 'package:flutter/material.dart';

/// The app's colours. Widgets use these names (`context.colors.primary`), never raw colour values,
/// so a festival theme changes the whole app. Text colours pass WCAG AA (4.5:1) on the backgrounds
/// they're used on; test/core/theme/contrast_test.dart checks it for every theme.
@immutable
class AppColors extends ThemeExtension<AppColors> {
  const AppColors({
    this.background = const Color(0xFFFBF7F0),
    this.primary = const Color(0xFF23754A),
    this.onPrimary = Colors.white,
    this.soft = const Color(0xFFE8F4EC),
    this.onSoft = const Color(0xFF1A5C3A),
    this.header = const [Color(0xFF1A5C3A), Color(0xFF23754A)],
    this.onHeader = Colors.white,
    this.accent = const Color(0xFFF2B33D),
    this.onAccent = const Color(0xFF3A2500),
    this.tile = const Color(0xFFF3EFE7),
    this.border = const Color(0xFFECE4D6),
  });

  // What a festival theme changes.

  /// The page behind the cards.
  final Color background;

  /// Buttons, links and selected things.
  final Color primary, onPrimary;

  /// Selected states and soft panels.
  final Color soft, onSoft;

  /// The top bar, a gradient from left to right, and the text on it.
  final List<Color> header;
  final Color onHeader;

  /// Small highlights, such as the cart's count and decorations.
  final Color accent, onAccent;

  /// Behind product photos and category pictures.
  final Color tile;

  final Color border;

  // The same in every theme, so their meaning never changes.
  Color get card => Colors.white;
  Color get ink => const Color(0xFF1F1F1F);
  Color get ink2 => const Color(0xFF4B5260);
  Color get ink3 => const Color(0xFF636A76);

  /// Savings and low-stock notes.
  Color get offer => const Color(0xFFA8480A);
  Color get offerSoft => const Color(0xFFFDEFE3);
  Color get success => const Color(0xFF1A5C3A);
  Color get successSoft => const Color(0xFFE8F4EC);
  Color get warning => const Color(0xFF78350F);
  Color get warningSoft => const Color(0xFFFEF3C7);
  Color get danger => const Color(0xFFB91C1C);
  Color get dangerSoft => const Color(0xFFFDECEC);

  @override
  AppColors copyWith() => this;

  @override
  AppColors lerp(AppColors? other, double t) {
    if (other == null) return this;
    Color mix(Color a, Color b) => Color.lerp(a, b, t)!;
    return AppColors(
      background: mix(background, other.background),
      primary: mix(primary, other.primary),
      onPrimary: mix(onPrimary, other.onPrimary),
      soft: mix(soft, other.soft),
      onSoft: mix(onSoft, other.onSoft),
      header: [mix(header.first, other.header.first), mix(header.last, other.header.last)],
      onHeader: mix(onHeader, other.onHeader),
      accent: mix(accent, other.accent),
      onAccent: mix(onAccent, other.onAccent),
      tile: mix(tile, other.tile),
      border: mix(border, other.border),
    );
  }
}

extension AppColorsOf on BuildContext {
  AppColors get colors => Theme.of(this).extension<AppColors>()!;
}
