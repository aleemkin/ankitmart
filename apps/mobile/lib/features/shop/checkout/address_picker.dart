import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/states.dart';
import '../account/addresses/address_label.dart';
import 'checkout_controller.dart';
import 'choice_card.dart';

/// Which of the customer's addresses the order goes to.
class AddressPicker extends StatelessWidget {
  const AddressPicker(this.controller, {super.key});
  final CheckoutController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final addresses = controller.addresses.data.value?.items ?? const [];
    final served = controller.served.data.value?.items;
    final chosen = controller.addressId.value;
    final add = OutlinedButton.icon(
      onPressed: controller.editAddress,
      icon: const Icon(Icons.add_location_alt_outlined, size: 20),
      label: const Text('Add a new address'),
    );
    if (addresses.isEmpty) {
      return Notice(
        icon: Icons.add_location_alt_outlined,
        title: 'Where should we deliver?',
        message: 'Add your address, and pin it on the map so we find you easily.',
        child: add,
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        if (controller.addressGone.value)
          const Notice(
            tone: NoticeTone.warning,
            icon: Icons.warning_amber_rounded,
            message: 'The address you chose was deleted. Please choose another one.',
          ),
        for (final a in addresses)
          ChoiceCard(
            key: ValueKey(a.id),
            selected: a.id == chosen,
            onSelect: () => controller.chooseAddress(a.id),
            icon: addressIcon(a.label),
            title: a.label,
            detail: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${a.name} · ${formatPhone(a.phone)}'),
                Text(formatAddress(line1: a.line1, landmark: a.landmark, pincode: a.pincode)),
                if (served != null && !served.any((area) => area.code == a.pincode))
                  Text(
                    "We're not delivering here right now",
                    style: TextStyle(color: context.colors.danger, fontWeight: FontWeight.w700),
                  ),
              ],
            ),
            trailing: IconButton(
              onPressed: () => controller.editAddress(a.id),
              tooltip: 'Edit ${a.label}',
              icon: Icon(Icons.edit_outlined, size: 20, color: context.colors.ink2),
            ),
          ),
        add,
      ],
    );
  });
}
