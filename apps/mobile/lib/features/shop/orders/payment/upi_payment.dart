import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../../core/device/links.dart';
import '../../../../core/text/format.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common.dart';
import '../../../../core/widgets/feedback.dart';
import '../../../../core/widgets/states.dart';
import '../../cart/panel.dart';
import '../../checkout/choice_card.dart';
import '../order_controller.dart';
import 'utr_form.dart';

/// Paying a UPI order: pay the shop, then send the 12-digit UTR number from the UPI app. The shop
/// checks it against its bank account. What the UPI app itself reports back is never used.
/// On a cancelled order, or once the shop has removed its UPI ID, only the UTR can be sent, for
/// someone who had paid already.
class UpiPayment extends StatefulWidget {
  const UpiPayment({super.key, required this.controller, required this.order});
  final OrderController controller;
  final Order order;

  @override
  State<UpiPayment> createState() => _UpiPaymentState();
}

class _UpiPaymentState extends State<UpiPayment> {
  bool _noApp = false;

  Future<void> _pay(Uri link) async {
    final opened = await openLink(link, failed: 'No UPI app was found on this phone.');
    if (mounted) setState(() => _noApp = !opened);
  }

  Widget _alreadyPaid(String text) => Panel(
    title: 'Already paid?',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 16,
      children: [Text(text), UtrForm(widget.controller)],
    ),
  );

  @override
  Widget build(BuildContext context) {
    final status = widget.order.status;
    if (status == OrderStatus.cancelled) {
      return _alreadyPaid(
        "Send us the UTR number, and we'll send your money back once we find it.",
      );
    }
    final link = Uri.tryParse(widget.order.upiLink ?? '');
    if (link == null || !link.hasScheme) {
      return isOpen(status)
          ? _alreadyPaid("Send us the UTR number, and we'll check your payment.")
          : const SizedBox.shrink();
    }
    final c = context.colors;
    final total = formatPaise(widget.order.amounts.total);
    // The same ID as the button pays to, never another one from the shop's settings.
    final upiId = link.queryParameters['pa'] ?? '';
    final onItsWay = status == OrderStatus.outForDelivery;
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
                    onItsWay
                        ? 'Pay now and send us the UTR number, or pay when your order arrives. '
                              "Please don't pay twice."
                        : 'Please pay this exact amount and send us the UTR number soon, or the '
                              "shop may cancel the order. Without the number, we can't find your "
                              'payment.',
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
                        onPressed: () => _pay(link),
                      ),
                      if (_noApp)
                        Notice(
                          tone: NoticeTone.warning,
                          title: 'No UPI app was found on this phone',
                          message:
                              'Pay from another phone to the UPI ID below, then send us the UTR '
                              'number.${onItsWay ? ' Or pay when your order arrives.' : ''}',
                        ),
                      if (upiId.isNotEmpty) _UpiId(upiId, total),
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

/// For paying from another phone, or by typing it in the UPI app.
class _UpiId extends StatelessWidget {
  const _UpiId(this.id, this.total);
  final String id, total;

  Future<void> _copy() async {
    await Clipboard.setData(ClipboardData(text: id));
    showMessage('UPI ID copied');
  }

  @override
  Widget build(BuildContext context) => Row(
    spacing: 8,
    children: [
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Or pay $total to this UPI ID from any phone:',
              style: TextStyle(fontSize: 13, color: context.colors.ink2),
            ),
            SelectableText(id, style: const TextStyle(fontWeight: FontWeight.w700)),
          ],
        ),
      ),
      TextButton.icon(
        onPressed: _copy,
        icon: const Icon(Icons.copy_rounded, size: 18),
        label: const Text('Copy'),
      ),
    ],
  );
}
