import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/state/shop.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';

/// "UPI or cash on delivery": how customers can pay right now, or "" if nothing is on. UPI also
/// needs the shop's UPI ID, which starts out empty.
String payBy(Settings settings) => [
  if (settings.upiEnabled && settings.upiVpa.isNotEmpty) 'UPI',
  if (settings.codEnabled) 'cash on delivery',
].join(' or ');

/// The shop's real terms, from its settings.
List<(IconData, String)> shopTerms(Settings s) {
  final pay = payBy(s);
  return [
    (Icons.local_shipping_outlined, deliveryFeeText(s.deliveryFee)),
    if (s.expressEnabled)
      (
        Icons.bolt_outlined,
        s.expressFee > 0 ? 'Express delivery +${formatPaise(s.expressFee)}' : 'Express delivery',
      ),
    if (pay.isNotEmpty) (Icons.account_balance_wallet_outlined, 'Pay by $pay'),
    (Icons.event_available_outlined, 'Pick your delivery slot'),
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
            for (final (icon, text) in shopTerms(settings))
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
