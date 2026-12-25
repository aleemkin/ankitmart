import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../../core/device/links.dart';
import '../../../../core/text/format.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common.dart';
import '../../../../core/widgets/states.dart';
import '../../checkout/choice_card.dart';
import '../order_controller.dart';
import 'utr_form.dart';

/// Paying a UPI order: pay the shop, then send the 12-digit UTR number from the UPI app. The shop
/// checks it against its bank account. What the UPI app itself reports back is never used.
class UpiPayment extends StatefulWidget {
  const UpiPayment({super.key, required this.controller, required this.order, required this.link});
  final OrderController controller;
  final Order order;
  final String link;

  @override
  State<UpiPayment> createState() => _UpiPaymentState();
}

class _UpiPaymentState extends State<UpiPayment> {
  bool _noApp = false;

  Future<void> _pay() async {
    final opened = await openLink(
      Uri.parse(widget.link),
      failed: 'No UPI app was found on this phone.',
    );
    if (mounted) setState(() => _noApp = !opened);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final total = formatPaise(widget.order.amounts.total);
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: c.card,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: c.primary, width: 2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            color: c.soft,
            padding: const EdgeInsets.all(16),
            child: DefaultTextStyle.merge(
              style: TextStyle(color: c.onSoft, height: 1.35),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Pay by UPI', style: TextStyle(fontWeight: FontWeight.w700)),
                  Text(
                    total,
                    style: const TextStyle(
                      fontSize: 34,
                      fontWeight: FontWeight.w800,
                      fontFeatures: tabular,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    widget.order.status == OrderStatus.outForDelivery
                        ? 'Pay now and send us the UTR number, or pay when your order arrives. '
                              "Please don't pay twice."
                        : 'Pay this exact amount, then send us the UTR number. Without it, we '
                              "can't find your payment.",
                  ),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                CheckoutStep(
                  number: 1,
                  title: 'Pay the shop',
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: 12,
                    children: [
                      BusyButton(
                        label: 'Pay with a UPI app',
                        icon: Icons.phone_android_rounded,
                        onPressed: _pay,
                      ),
                      if (_noApp)
                        const Notice(
                          tone: NoticeTone.warning,
                          title: 'No UPI app was found on this phone',
                          message:
                              'Install one and try again, or pay when your order is delivered.',
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
                CheckoutStep(
                  number: 2,
                  title: 'Send us the UTR number',
                  child: UtrForm(widget.controller),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
