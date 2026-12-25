import '../../../core/text/format.dart';

enum _Kind { grams, millilitres, pieces, packs }

final _size = RegExp(
  r'^(?:(\d+)\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*'
  r'(kg|g|gm|gms|ml|l|ltr|litres?|pcs?|pieces?|packs?)$',
  caseSensitive: false,
);

/// How much a size label holds: "4 x 100 g" is 400 grams. Null when it can't be read for certain.
({double amount, _Kind kind})? _parse(String label) {
  final match = _size.firstMatch(label.trim());
  if (match == null) return null;
  final amount = double.parse(match[2]!) * (match[1] == null ? 1 : int.parse(match[1]!));
  if (amount <= 0) return null;
  final unit = match[3]!.toLowerCase();
  return switch (unit) {
    'kg' => (amount: amount * 1000, kind: _Kind.grams),
    'g' || 'gm' || 'gms' => (amount: amount, kind: _Kind.grams),
    'ml' => (amount: amount, kind: _Kind.millilitres),
    _ when unit.startsWith('l') => (amount: amount * 1000, kind: _Kind.millilitres),
    _ when unit.startsWith('pack') => (amount: amount, kind: _Kind.packs),
    _ => (amount: amount, kind: _Kind.pieces),
  };
}

/// Whether a label is a kilo or a litre, or more.
bool isBulk(String label) => switch (_parse(label)) {
  (:final amount, kind: _Kind.grams || _Kind.millilitres) => amount >= 1000,
  _ => false,
};

/// What the size costs per unit, such as "₹18/100 g" for 500 g at ₹90, or null when the label isn't
/// a plain weight, volume or count.
///
/// Small sizes are per 100 g or ml, bulk ones per kg or L. A list of sizes passes [bulk] so that
/// all of them can be compared, and [always] to also show a price that only repeats the size's own.
String? unitPrice(String label, int price, {bool? bulk, bool always = false}) {
  final size = _parse(label);
  if (size == null) return null;
  final large = bulk ?? size.amount >= 1000;
  final (per, unit) = switch (size.kind) {
    _Kind.grams => large ? (1000, 'kg') : (100, '100 g'),
    _Kind.millilitres => large ? (1000, 'L') : (100, '100 ml'),
    _Kind.pieces => (1, 'piece'),
    _Kind.packs => (1, 'pack'),
  };
  if (!always && size.amount == per) return null;
  return '${formatPaise((price * per / size.amount).round())}/$unit';
}
