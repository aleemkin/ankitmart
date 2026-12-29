import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import '../../../../core/api/api.dart';
import '../../../../core/device/links.dart';
import '../../../../core/state/shop.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common.dart';
import '../../../../core/widgets/feedback.dart';
import '../../checkout/unconfirmed.dart';
import '../order_controller.dart';

/// Null when it's a UTR number: exactly 12 digits.
String? utrProblem(String utr) =>
    RegExp(r'^\d{12}$').hasMatch(utr) ? null : 'The UTR is the 12-digit number in your UPI app';

/// What to say under the field while typing.
String utrHint(String utr) {
  if (utr.length > 12) return "That's ${utr.length} digits. The UTR number has exactly 12.";
  if (utr.isNotEmpty && utr.length < 12) return '${utr.length} of 12 digits';
  return 'The 12-digit number your UPI app shows after paying';
}

/// The customer sends the UTR number of their UPI payment, for the shop to check.
class UtrForm extends StatelessWidget {
  const UtrForm(this.controller, {super.key});
  final OrderController controller;

  Future<void> _send(BuildContext context) async {
    final utr = controller.utr.text;
    controller.utrError.value = utrProblem(utr);
    if (controller.utrError.value != null) return;
    FocusScope.of(context).unfocus();
    final spaced = [for (var i = 0; i < 12; i += 4) utr.substring(i, i + 4)].join(' ');
    final sure = await confirmDialog(
      icon: Icons.pin_rounded,
      title: 'Is this UTR number right?',
      message: "$spaced\n\nYou can send it only once, and it can't be changed after that.",
      confirm: 'Yes, send it',
      cancel: 'Check again',
    );
    // Sent also if the order changed while they were asked: the API says whether it still can be.
    if (!sure) return;
    try {
      await controller.sendUtr(utr);
      showMessage("Thank you! We'll check your payment shortly.");
    } on ApiProblem catch (problem) {
      final order = controller.order.data.value;
      final formStays = !controller.isClosed && order != null && canSendUtr(order);
      if (formStays) {
        controller.utrError.value = problem.message;
      } else if (order?.payment.status == PaymentStatus.collected) {
        // They may have paid twice, and nothing else says so. It stays on the page; the message is
        // for who has scrolled away or left.
        Shop.to.refusedUtrs[controller.id] = problem.message;
        final phone = Shop.to.phone;
        showOrderMessage(
          problem.message,
          action: phone == null ? null : 'Call the shop',
          onAction: phone == null ? null : () => callPhone(phone),
        );
      } else {
        showProblem(problem);
      }
    }
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 12,
    children: [
      ValueListenableBuilder(
        valueListenable: controller.utr,
        builder: (_, typed, _) => Obx(
          () => TextField(
            controller: controller.utr,
            keyboardType: TextInputType.number,
            autocorrect: false,
            enableSuggestions: false,
            // Never cut to 12 digits: a longer number is the wrong one, and it can be sent only once.
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
            onChanged: (_) => controller.utrError.value = null,
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.5,
              fontFeatures: tabular,
            ),
            decoration: InputDecoration(
              labelText: 'UTR / UPI reference number',
              helperText: utrHint(typed.text),
              helperMaxLines: 3,
              errorText: controller.utrError.value,
              errorMaxLines: 5,
            ),
          ),
        ),
      ),
      BusyButton(label: 'Send UTR number', onPressed: () => _send(context)),
      Text(
        'You can send it only once, so please check it first.',
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.bodySmall,
      ),
    ],
  );
}
