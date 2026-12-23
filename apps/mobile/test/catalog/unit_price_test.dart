import 'package:ankitmart/features/shop/catalog/unit_price.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('unit price: per 100 g or ml for small sizes, per kg or L for bulk ones', () {
    expect(unitPrice('500 g', 9000), '₹18/100 g');
    expect(unitPrice('5 kg', 30000), '₹60/kg');
    expect(unitPrice('2 L', 9000), '₹45/L');
    expect(unitPrice('750 ml', 4000), '₹5.33/100 ml');
    expect(unitPrice('1.5 kg', 9000), '₹60/kg');
    expect(unitPrice('6 pcs', 3600), '₹6/piece');
    expect(unitPrice('4 pack', 5200), '₹13/pack');
    expect(unitPrice('4 x 100 g', 14000), '₹35/100 g');
    expect(unitPrice('3x200G', 5400), '₹9/100 g');
  });

  test('unit price: nothing when it would only repeat the price', () {
    for (final label in ['1 kg', '1 L', '100 g', '1 pc']) {
      expect(unitPrice(label, 5000), isNull, reason: label);
    }
  });

  test('unit price: nothing when the label is not a plain amount', () {
    for (final label in [
      '1 bunch',
      '25 bags',
      '2 rolls',
      '9 m',
      '0 g',
      '',
      'Large',
      '500 g + 50 g free',
      'Tin of 24 jars',
      '500 g pouch',
    ]) {
      expect(unitPrice(label, 5000), isNull, reason: label);
    }
  });

  test('unit price: a list of sizes can be compared', () {
    expect(isBulk('1 kg'), isTrue);
    expect(isBulk('500 g'), isFalse);
    expect(isBulk('12 pcs'), isFalse);
    expect(unitPrice('500 g', 2400, bulk: true, always: true), '₹48/kg');
    expect(unitPrice('1 kg', 4500, bulk: true, always: true), '₹45/kg');
  });
}
