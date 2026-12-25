import 'package:ankitmart/core/theme/admin_theme.dart';
import 'package:ankitmart/core/theme/festivals.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/contrast.dart';

void main() {
  for (final (label, c) in [
    for (final look in AppLook.values) (look.label, look.colors),
    ('Admin mode', adminColors),
  ]) {
    test('$label: text passes WCAG AA', () {
      final pairs = {
        'onPrimary on primary': (c.onPrimary, c.primary),
        'onSoft on soft': (c.onSoft, c.soft),
        'onHeader on header start': (c.onHeader, c.header.first),
        'onHeader on header end': (c.onHeader, c.header.last),
        'onAccent on accent': (c.onAccent, c.accent),
        'primary on soft': (c.primary, c.soft),
        'offer on its panel': (c.offer, c.offerSoft),
        'success on its panel': (c.success, c.successSoft),
        'warning on its panel': (c.warning, c.warningSoft),
        'danger on its panel': (c.danger, c.dangerSoft),
        'ink on tile': (c.ink, c.tile),
        'message action': (c.soft, c.ink),
        for (final (name, color) in [
          ('primary', c.primary),
          ('ink', c.ink),
          ('ink2', c.ink2),
          ('ink3', c.ink3),
          ('offer', c.offer),
          ('success', c.success),
          ('warning', c.warning),
          ('danger', c.danger),
        ]) ...{'$name on background': (color, c.background), '$name on card': (color, c.card)},
      };
      for (final MapEntry(:key, value: (text, behind)) in pairs.entries) {
        expect(contrast(text, behind), greaterThanOrEqualTo(4.5), reason: key);
      }
    });
  }
}
