import 'package:flutter/material.dart';

import 'app_colors.dart';
import 'app_theme.dart';

/// Admin mode always looks the same, whichever festival the shop is wearing: white and grey, with
/// green only for what can be tapped or is done.
const adminColors = AppColors(
  background: Color(0xFFF4F5F7),
  tile: Color(0xFFF1F3F5),
  border: Color(0xFFE2E5EA),
  header: [Colors.white, Colors.white],
  onHeader: Color(0xFF1F1F1F),
);

final adminTheme = () {
  final base = buildTheme(adminColors);
  const c = adminColors;
  return base.copyWith(
    appBarTheme: base.appBarTheme.copyWith(
      backgroundColor: c.card,
      scrolledUnderElevation: 0,
      shape: Border(bottom: BorderSide(color: c.border)),
    ),
    cardTheme: base.cardTheme.copyWith(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: c.border),
      ),
    ),
    bottomSheetTheme: base.bottomSheetTheme.copyWith(backgroundColor: c.card),
  );
}();
