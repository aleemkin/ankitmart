import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/states.dart';
import 'checkout_controller.dart';
import 'choice_card.dart';
import 'offers.dart';

/// When the order comes: Express while it's on, or one of today's or tomorrow's slots.
class DeliveryPicker extends StatelessWidget {
  const DeliveryPicker(this.controller, {super.key});
  final CheckoutController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final options = controller.options.data.value;
    final chosen = controller.delivery.value;
    final gone = controller.choiceGone.value;
    if (options == null) return const SizedBox.shrink();
    if (firstChoice(options) == null) {
      return const Notice(
        tone: NoticeTone.warning,
        message: 'There are no delivery times left right now. Please check back later.',
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        if (gone && chosen == null)
          const Notice(
            tone: NoticeTone.warning,
            icon: Icons.warning_amber_rounded,
            message: "The time you chose isn't available any more. Please choose another one.",
          ),
        if (options.express.enabled)
          ChoiceCard(
            selected: chosen?.type == DeliveryType.express,
            onSelect: () => controller.chooseDelivery(DeliveryChoice(type: DeliveryType.express)),
            icon: Icons.bolt_rounded,
            title: 'Express delivery',
            detail: const Text('As soon as possible, today'),
            trailing: Padding(
              padding: const EdgeInsets.only(left: 8),
              child: Text(
                options.express.fee > 0 ? '+${formatPaise(options.express.fee)}' : 'No extra fee',
                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5),
              ),
            ),
          ),
        for (final day in options.days)
          if (day.slots.isNotEmpty)
            _Day(day: day, chosen: chosen, onSelect: controller.chooseDelivery),
      ],
    );
  });
}

class _Day extends StatelessWidget {
  const _Day({required this.day, required this.chosen, required this.onSelect});
  final DeliveryDay day;
  final DeliveryChoice? chosen;
  final void Function(DeliveryChoice) onSelect;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 8,
    children: [
      Text(
        '${day.label}, ${formatDay(day.date)}',
        style: TextStyle(color: context.colors.ink2, fontWeight: FontWeight.w700, fontSize: 13.5),
      ),
      LayoutBuilder(
        builder: (context, box) => Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final slot in day.slots)
              SizedBox(
                width: (box.maxWidth - 8) / 2,
                child: ChoiceBox(
                  selected: slotChoice(slot, day) == chosen,
                  onSelect: () => onSelect(slotChoice(slot, day)),
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 48),
                    alignment: Alignment.center,
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
                    child: Text(
                      slot.label,
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    ],
  );
}
