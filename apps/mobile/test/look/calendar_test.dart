import 'package:ankitmart/core/theme/festivals.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('each look starts and ends on the right day', () {
    const days = {
      AppLook.eid: [
        ('2027-03-06', '2027-03-11'),
        ('2028-02-22', '2028-02-27'),
        ('2029-02-10', '2029-02-15'),
      ],
      AppLook.holi: [
        ('2027-03-17', '2027-03-23'),
        ('2028-03-06', '2028-03-12'),
        ('2029-02-24', '2029-03-02'),
      ],
      AppLook.ganesh: [
        ('2027-08-31', '2027-09-14'),
        ('2028-08-19', '2028-09-02'),
        ('2029-09-07', '2029-09-21'),
      ],
      AppLook.navratri: [
        ('2027-09-28', '2027-10-09'),
        ('2028-09-17', '2028-09-27'),
        ('2029-10-06', '2029-10-16'),
      ],
      AppLook.diwali: [
        ('2027-10-19', '2027-10-31'),
        ('2028-10-07', '2028-10-19'),
        ('2029-10-26', '2029-11-07'),
      ],
    };
    for (final MapEntry(key: look, value: ranges) in days.entries) {
      for (final (from, to) in ranges) {
        final first = DateTime.parse('${from}T00:00:00Z'), last = DateTime.parse('${to}T23:59:59Z');
        expect(lookFor(first.subtract(const Duration(seconds: 1))), AppLook.classic, reason: from);
        expect(lookFor(first), look, reason: from);
        expect(lookFor(last), look, reason: to);
        expect(lookFor(last.add(const Duration(seconds: 1))), AppLook.classic, reason: to);
      }
    }
  });

  test('Christmas goes straight over into New Year', () {
    for (final year in [2026, 2027, 2040]) {
      expect(lookFor(DateTime.utc(year, 12, 17)), AppLook.classic);
      expect(lookFor(DateTime.utc(year, 12, 18)), AppLook.christmas);
      expect(lookFor(DateTime.utc(year, 12, 26)), AppLook.christmas);
      expect(lookFor(DateTime.utc(year, 12, 27)), AppLook.newYear);
      expect(lookFor(DateTime.utc(year + 1, 1, 2)), AppLook.newYear);
      expect(lookFor(DateTime.utc(year + 1, 1, 3)), AppLook.classic);
    }
  });

  test('festivals are in order, never overlap, and contain their main day', () {
    for (final year in [2026, 2027, 2028, 2029, 2030]) {
      DateTime? before;
      for (final days in festivalsAround(year)) {
        if (before != null) expect(days.from.isAfter(before), isTrue, reason: '${days.from}');
        expect(days.day.isBefore(days.from) || days.day.isAfter(days.to), isFalse);
        before = days.to;
      }
    }
  });

  test('knows the next festival, also after the moon calendar ends', () {
    expect(nextFestival(DateTime(2026, 12, 23)).look, AppLook.newYear);
    expect(nextFestival(DateTime(2026, 12, 28)).look, AppLook.eid);
    expect(nextFestival(DateTime(2027, 3, 10)).look, AppLook.holi);
    expect(nextFestival(DateTime(2027, 11, 1)).day, DateTime.utc(2027, 12, 25));
    expect(nextFestival(DateTime(2031, 3, 1)).day, DateTime.utc(2031, 12, 25));
    expect(lookFor(DateTime(2030, 3, 20)), AppLook.classic);
  });
}
