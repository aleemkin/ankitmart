import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/state/shop.dart';
import '../../../core/widgets/states.dart';
import 'checkout_controller.dart';
import 'choice_card.dart';
import 'offers.dart';

/// How the customer pays, from what the shop takes right now.
class PaymentPicker extends StatelessWidget {
  const PaymentPicker(this.controller, {super.key});
  final CheckoutController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final settings = Shop.to.settings.data.value;
    final chosen = controller.payment.value;
    if (settings == null) return const SizedBox.shrink();
    if (firstMethod(settings) == null) {
      return const Notice(
        tone: NoticeTone.warning,
        message: "The shop isn't taking payments right now. Please check back later.",
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        if (methodOffered(PaymentMethod.upi, settings))
          ChoiceCard(
            selected: chosen == PaymentMethod.upi,
            onSelect: () => controller.choosePayment(PaymentMethod.upi),
            icon: Icons.phone_android_rounded,
            title: 'Pay now by UPI',
            detail: const Text(
              'Place the order, then pay with any UPI app and send us the 12-digit UTR number '
              'it shows',
            ),
          ),
        if (methodOffered(PaymentMethod.cod, settings))
          ChoiceCard(
            selected: chosen == PaymentMethod.cod,
            onSelect: () => controller.choosePayment(PaymentMethod.cod),
            icon: Icons.payments_outlined,
            title: 'Pay on delivery',
            detail: const Text('Cash, or scan our UPI QR at your door'),
          ),
      ],
    );
  });
}
