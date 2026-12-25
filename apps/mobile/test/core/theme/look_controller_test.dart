import 'package:ankitmart/core/state/store.dart';
import 'package:ankitmart/core/theme/app_colors.dart';
import 'package:ankitmart/core/theme/app_theme.dart';
import 'package:ankitmart/core/theme/festivals.dart';
import 'package:ankitmart/core/theme/look_controller.dart';
import 'package:ankitmart_api/ankitmart_api.dart' show AppTheme;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../helpers.dart';

/// Opens the app with what the phone saved last time.
Future<LookController> _open({String? saved}) async {
  await startTest(prefs: {if (saved != null) 'app_theme': '"$saved"' else 'app_theme': 'null'});
  final looks = LookController(Store(await SharedPreferences.getInstance()))..onStart();
  addTearDown(looks.onDelete.call);
  return looks;
}

void main() {
  for (final (saved, look) in [
    (null, AppLook.classic),
    ('diwali', AppLook.diwali),
    ('a theme no longer there', AppLook.classic),
    ('auto', AppLook.classic), // from when the app followed a calendar
  ]) {
    test('opens at once with the saved theme: $saved', () async {
      expect((await _open(saved: saved)).look.value, look);
    });
  }

  testWidgets("the admin's choice comes on behind the opening, and is saved", (tester) async {
    final looks = await _open();
    late Color page;
    await pumpPage(
      tester,
      Builder(
        builder: (context) {
          page = context.colors.primary;
          return const Scaffold();
        },
      ),
    );
    looks.choose(AppTheme.newYear);
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(looks.look.value, AppLook.newYear);
    expect(page, AppLook.newYear.colors.primary);
    expect((await SharedPreferences.getInstance()).getString('app_theme'), '"newYear"');
  });

  testWidgets('it never changes in front of someone, but once they left', (tester) async {
    final looks = await _open(saved: 'classic');
    await pumpPage(tester, const Scaffold());
    looks
      ..shown()
      ..choose(AppTheme.eid);
    expect(looks.look.value, AppLook.classic);
    expect((await SharedPreferences.getInstance()).getString('app_theme'), '"eid"');
    looks
      ..didChangeAppLifecycleState(AppLifecycleState.inactive)
      ..didChangeAppLifecycleState(AppLifecycleState.hidden);
    expect(looks.look.value, AppLook.classic);
    looks.didChangeAppLifecycleState(AppLifecycleState.paused);
    expect(looks.look.value, AppLook.eid);
    await tester.pump(const Duration(seconds: 1));
  });

  test('a theme this version of the app does not know changes nothing', () async {
    final looks = await _open(saved: 'holi');
    looks.choose(AppTheme.unknownDefaultOpenApi);
    expect(looks.look.value, AppLook.holi);
  });

  test('every look makes a theme with its own colours, and the API can name it', () {
    final names = AppTheme.values.map((theme) => theme.name);
    for (final look in AppLook.values) {
      final theme = buildTheme(look.colors);
      expect(theme.extension<AppColors>(), look.colors);
      expect(theme.colorScheme.secondaryContainer, look.colors.soft);
      expect(names, contains(look.name));
    }
  });
}
