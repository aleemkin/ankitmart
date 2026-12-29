import 'package:ankitmart_api/ankitmart_api.dart';

import '../../../core/text/format.dart';

/// UPI also needs the shop's UPI ID, which starts out empty.
bool methodOffered(PaymentMethod method, Settings settings) => switch (method) {
  PaymentMethod.upi => settings.upiEnabled && settings.upiVpa.isNotEmpty,
  PaymentMethod.cod => settings.codEnabled,
  PaymentMethod.unknownDefaultOpenApi => false,
};

/// UPI when the shop takes it, until the customer picks.
PaymentMethod? firstMethod(Settings settings) => [
  PaymentMethod.upi,
  PaymentMethod.cod,
].where((method) => methodOffered(method, settings)).firstOrNull;

/// The first slot, or Express when there are no slots left.
DeliveryChoice? firstChoice(DeliveryOptions options) {
  for (final day in options.days) {
    final slot = day.slots.firstOrNull;
    if (slot != null) return slotChoice(slot, day);
  }
  return options.express.enabled ? DeliveryChoice(type: DeliveryType.express) : null;
}

/// With the time the customer sees, so the order isn't placed for another one if the shop has
/// changed the slot since.
DeliveryChoice slotChoice(DeliveryDaySlotsInner slot, DeliveryDay day) =>
    DeliveryChoice(type: DeliveryType.slot, slotId: slot.id, date: day.date, slotLabel: slot.label);

bool isStillOffered(DeliveryChoice choice, DeliveryOptions options) =>
    choice.type == DeliveryType.express
    ? options.express.enabled
    : options.days.any((day) => day.slots.any((slot) => slotChoice(slot, day) == choice));

/// The words on the button that places the order.
String placeLabel(PaymentMethod? method, int? total) => switch ((method, total)) {
  (_, null) => 'Place order',
  (PaymentMethod.upi, final total?) => 'Place order · pay ${formatPaise(total)} by UPI',
  (_, final total?) => 'Place order · ${formatPaise(total)}',
};
