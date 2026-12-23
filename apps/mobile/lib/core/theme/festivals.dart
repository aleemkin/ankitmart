import 'package:flutter/painting.dart';

import 'app_colors.dart';

/// The looks the app can wear: its own, and one for each of five Indian festivals.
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
  );

  const AppLook(this.label, this.greeting, this.colors);

  final String label;

  /// Drawn by Greeting with a font that has only these letters: see assets/fonts/README.md.
  final String greeting;
  final AppColors colors;

  bool get isFestival => this != classic;
}

/// A festival's days in the app: [from] is a few days early, when people shop for it, and [day] is
/// the main day. Both [from] and [to] are included.
class FestivalDays {
  FestivalDays._(this.look, int year, (int, int) from, (int, int) day, (int, int) to)
    : from = DateTime.utc(year, from.$1, from.$2),
      day = DateTime.utc(year, day.$1, day.$2),
      to = DateTime.utc(year, to.$1, to.$2);

  final AppLook look;
  final DateTime from, day, to;
}

/// Written as (month, day), in order and never overlapping. The dates follow the moon, so they
/// can't be worked out here: add the next years before 2029 ends. After the last one the app is
/// simply classic.
final festivalCalendar = [
  FestivalDays._(AppLook.eid, 2027, (3, 6), (3, 10), (3, 11)),
  FestivalDays._(AppLook.holi, 2027, (3, 17), (3, 22), (3, 23)),
  FestivalDays._(AppLook.ganesh, 2027, (8, 31), (9, 4), (9, 14)),
  FestivalDays._(AppLook.navratri, 2027, (9, 28), (9, 30), (10, 9)),
  FestivalDays._(AppLook.diwali, 2027, (10, 19), (10, 29), (10, 31)),

  FestivalDays._(AppLook.eid, 2028, (2, 22), (2, 26), (2, 27)),
  FestivalDays._(AppLook.holi, 2028, (3, 6), (3, 11), (3, 12)),
  FestivalDays._(AppLook.ganesh, 2028, (8, 19), (8, 23), (9, 2)),
  FestivalDays._(AppLook.navratri, 2028, (9, 17), (9, 19), (9, 27)),
  FestivalDays._(AppLook.diwali, 2028, (10, 7), (10, 17), (10, 19)),

  FestivalDays._(AppLook.eid, 2029, (2, 10), (2, 14), (2, 15)),
  FestivalDays._(AppLook.holi, 2029, (2, 24), (3, 1), (3, 2)),
  FestivalDays._(AppLook.ganesh, 2029, (9, 7), (9, 11), (9, 21)),
  FestivalDays._(AppLook.navratri, 2029, (10, 6), (10, 8), (10, 16)),
  FestivalDays._(AppLook.diwali, 2029, (10, 26), (11, 5), (11, 7)),
];

/// The look for a day in India: a festival's while its days last, otherwise [AppLook.classic].
AppLook lookFor(DateTime indiaDate) {
  final date = _dateOnly(indiaDate);
  for (final days in festivalCalendar) {
    if (!date.isBefore(days.from) && !date.isAfter(days.to)) return days.look;
  }
  return AppLook.classic;
}

/// The next festival whose look hasn't started yet, or null after the calendar's last one.
FestivalDays? nextFestival(DateTime indiaDate) {
  final date = _dateOnly(indiaDate);
  for (final days in festivalCalendar) {
    if (days.from.isAfter(date)) return days;
  }
  return null;
}

DateTime _dateOnly(DateTime date) => DateTime.utc(date.year, date.month, date.day);
