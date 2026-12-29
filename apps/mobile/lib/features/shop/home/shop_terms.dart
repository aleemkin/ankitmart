import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/state/shop.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../checkout/offers.dart';

/// "UPI now, or cash or UPI at your door": how customers can pay right now, or "" if nothing is on.
String payBy(Settings settings) {
  final upi = methodOffered(PaymentMethod.upi, settings);
  return switch ((upi, settings.codEnabled)) {
    (true, true) => 'UPI now, or cash or UPI at your door',
    (true, false) => 'UPI',
    (false, true) => 'cash or UPI at your door',
    (false, false) => '',
  };
}

/// The shop's real terms, from its settings. [slots]: whether there are delivery slots to pick.
List<(IconData, String)> shopTerms(Settings s, {bool slots = true}) {
  final pay = payBy(s);
  return [
    (Icons.local_shipping_outlined, deliveryFeeText(s.deliveryFee)),
    if (s.expressEnabled)
      (
        Icons.bolt_outlined,
        s.expressFee > 0 ? 'Express delivery +${formatPaise(s.expressFee)}' : 'Express delivery',
      ),
    if (pay.isNotEmpty) (Icons.account_balance_wallet_outlined, 'Pay by $pay'),
    if (slots) (Icons.event_available_outlined, 'Pick your delivery slot'),
    (Icons.inventory_2_outlined, 'See each step of your order'),
    if (s.minOrderValue > 0)
      (Icons.shopping_bag_outlined, 'Minimum order ${formatPaise(s.minOrderValue)}'),
  ];
}

/// The shop's terms in a strip to swipe through, so nobody meets a fee first at checkout.
class ShopTerms extends StatelessWidget {
  const ShopTerms({super.key});

  @override
  Widget build(BuildContext context) => Obx(() {
    final settings = Shop.to.settings.data.value;
    if (settings == null) return const SizedBox.shrink();
    final c = context.colors;
    return Semantics(
      container: true,
      label: 'Delivery and payment',
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
        child: Row(
          spacing: 8,
          children: [
            for (final (icon, text) in shopTerms(settings, slots: !Shop.to.noSlots))
              Container(
                padding: const EdgeInsets.fromLTRB(10, 8, 13, 8),
                decoration: BoxDecoration(color: c.soft, borderRadius: BorderRadius.circular(12)),
                child: Row(
                  spacing: 7,
                  children: [
                    Icon(icon, size: 17, color: c.onSoft),
                    Text(
                      text,
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: c.onSoft,
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  });
}
