import 'package:flutter/painting.dart';

import 'app_colors.dart';

/// The looks the app can wear: its own, and one for each festival.
enum AppLook {
  classic('Classic', '', AppColors()),

  // Gulal: magenta powder, with turquoise as the highlight.
  holi(
    'Holi',
    'Happy Holi',
    AppColors(
      background: Color(0xFFFEF7FB),
      primary: Color(0xFFBE1660),
      soft: Color(0xFFFDE6F0),
      onSoft: Color(0xFF8C0F49),
      header: [Color(0xFF74188A), Color(0xFFB8125F)],
      accent: Color(0xFF2FD0CB),
      onAccent: Color(0xFF05302F),
      tile: Color(0xFFFAEEF6),
      border: Color(0xFFF3DCE9),
    ),
  ),

  // A deep teal night, with moonlit gold and ivory.
  eid(
    'Eid',
    'Eid Mubarak',
    AppColors(
      background: Color(0xFFFAF8EF),
      primary: Color(0xFF0B5F69),
      soft: Color(0xFFDDF0F0),
      onSoft: Color(0xFF08474F),
      header: [Color(0xFF052C3B), Color(0xFF0A5560)],
      onHeader: Color(0xFFFFF9E8),
      accent: Color(0xFFE5C46F),
      onAccent: Color(0xFF33270A),
      tile: Color(0xFFF0F1E8),
      border: Color(0xFFE2E4D6),
    ),
  ),

  // Vermilion and saffron, with marigold.
  ganesh(
    'Ganesh Chaturthi',
    'Ganpati Bappa Morya',
    AppColors(
      background: Color(0xFFFFF9EF),
      primary: Color(0xFFC03A0C),
      soft: Color(0xFFFFEEDB),
      onSoft: Color(0xFF86290A),
      header: [Color(0xFF93201A), Color(0xFFBF430B)],
      accent: Color(0xFFFFB11F),
      onAccent: Color(0xFF451C00),
      tile: Color(0xFFFBF1E1),
      border: Color(0xFFF3E2C9),
    ),
  ),

  // A garba night: indigo and purple, with hot pink.
  navratri(
    'Navratri',
    'Happy Navratri',
    AppColors(
      background: Color(0xFFFAF8FF),
      primary: Color(0xFF5B21A6),
      soft: Color(0xFFEEE6FC),
      onSoft: Color(0xFF451986),
      header: [Color(0xFF2B1270), Color(0xFF6A1B9A)],
      accent: Color(0xFFFF64A8),
      onAccent: Color(0xFF33041D),
      tile: Color(0xFFF3EFFB),
      border: Color(0xFFE6DDF5),
    ),
  ),

  // Maroon into midnight, lit by diyas.
  diwali(
    'Diwali',
    'Happy Diwali',
    AppColors(
      background: Color(0xFFFFFAF1),
      primary: Color(0xFF871B3C),
      soft: Color(0xFFFBE9DD),
      onSoft: Color(0xFF6B1430),
      header: [Color(0xFF701631), Color(0xFF220E3F)],
      onHeader: Color(0xFFFFF7E6),
      accent: Color(0xFFFFC34D),
      onAccent: Color(0xFF3D1F00),
      tile: Color(0xFFF9F0E1),
      border: Color(0xFFF0E0C8),
    ),
  ),

  // A pine forest at night, with holly red price tags.
  christmas(
    'Christmas',
    'Merry Christmas',
    AppColors(
      background: Color(0xFFF7FAF8),
      primary: Color(0xFF0E5A43),
      soft: Color(0xFFE2F1EA),
      onSoft: Color(0xFF0B4534),
      header: [Color(0xFF08332A), Color(0xFF0E5440)],
      accent: Color(0xFFC62838),
      onAccent: Color(0xFFFFFFFF),
      tile: Color(0xFFEEF4F0),
      border: Color(0xFFDCE7E0),
    ),
  ),

  // Midnight blue, with champagne.
  newYear(
    'New Year',
    'Happy New Year',
    AppColors(
      background: Color(0xFFF8F9FD),
      primary: Color(0xFF1D3F8F),
      soft: Color(0xFFE4EBFB),
      onSoft: Color(0xFF16326F),
      header: [Color(0xFF080F2B), Color(0xFF14356B)],
      onHeader: Color(0xFFFFF9EA),
      accent: Color(0xFFF0CE7A),
      onAccent: Color(0xFF2E2205),
      tile: Color(0xFFEEF1F8),
      border: Color(0xFFDCE2F0),
    ),
  );

  const AppLook(this.label, this.greeting, this.colors);

  final String label;

  /// Drawn by Greeting with a font that has only these letters: see assets/fonts/README.md.
  final String greeting;
  final AppColors colors;

  bool get isFestival => this != classic;

  /// The plain colour the opening starts with. Android draws that part (LaunchTheme in
  /// res/values/launch_looks.xml), so run tool/make_icons.dart after changing it.
  Color get ground =>
      isFestival ? Color.lerp(colors.header.first, colors.header.last, 0.4)! : colors.primary;
}
