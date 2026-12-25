import 'package:ankitmart_api/ankitmart_api.dart' hide LatLng;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/states.dart';
import '../tracking/location_source.dart';
import 'deliveries_controller.dart';
import 'delivery_card.dart';
import 'order_text.dart';
import 'totals.dart';

/// Today's deliveries as cards.
class DeliveriesList extends StatelessWidget {
  const DeliveriesList({super.key, required this.controller});
  final DeliveriesController controller;

  @override
  Widget build(BuildContext context) => ResourceView<List<AdminOrder>>(
    resource: controller.open,
    skeleton: const _Loading(),
    builder: (context, _) => Obx(() {
      final orders = controller.orders;
      final here = controller.here.value;
      final rows = <Widget>[
        if (orders.isEmpty)
          // The list around it does the scrolling, so that pulling down loads it again.
          const IgnorePointer(
            child: EmptyState(
              lottie: 'all-done',
              title: 'All done for today',
              message:
                  "New orders for today show up here by themselves. Tomorrow's orders are on the "
                  'website, under Orders.',
            ),
          )
        else ...[
          Totals([
            ('${orders.length}', 'To deliver'),
            (formatPaise(totalOf(orders.where(toCollect))), 'To collect'),
            ('${controller.done.length}', 'Done'),
          ]),
          _SortLine(controller),
          for (final (index, order) in orders.indexed)
            DeliveryCard(
              key: ValueKey(order.id),
              order: order,
              number: index + 1,
              metres: metresTo(order, here),
            ),
        ],
      ];
      return ListView.separated(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(16, 12, 16, 16 + MediaQuery.paddingOf(context).bottom),
        itemCount: rows.length,
        separatorBuilder: (_, _) => const SizedBox(height: 10),
        itemBuilder: (_, index) => rows[index],
      );
    }),
  );
}

/// What was delivered today, one line each.
class DoneList extends StatelessWidget {
  const DoneList({super.key, required this.controller});
  final DeliveriesController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final done = controller.done;
    return RefreshIndicator(
      onRefresh: controller.reload,
      child: done.isEmpty
          ? const EmptyState(
              lottie: 'delivery',
              title: 'Nothing delivered yet today',
              message: 'Orders you mark as delivered show up here.',
            )
          : ListView.separated(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: EdgeInsets.fromLTRB(16, 12, 16, 16 + MediaQuery.paddingOf(context).bottom),
              itemCount: done.length + 1,
              separatorBuilder: (_, _) => const SizedBox(height: 10),
              itemBuilder: (_, index) => index == 0
                  ? Totals([
                      ('${done.length}', 'Delivered'),
                      (
                        formatPaise(
                          totalOf(done.where((o) => o.payment.collectedVia == CollectedVia.cash)),
                        ),
                        'Cash collected',
                      ),
                    ])
                  : DeliveryCard(key: ValueKey(done[index - 1].id), order: done[index - 1]),
            ),
    );
  });
}

/// How the list is sorted, and how to sort it by distance when it isn't.
class _SortLine extends StatelessWidget {
  const _SortLine(this.controller);
  final DeliveriesController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final ready = controller.access.value == LocationAccess.ready;
    final style = TextStyle(fontSize: 13, color: context.colors.ink2);
    if (controller.byDistance) return Text('Nearest first', style: style);
    return Row(
      children: [
        Expanded(child: Text('Express first, then by time', style: style)),
        if (controller.access.value != null)
          TextButton.icon(
            onPressed: controller.useLocation,
            icon: const Icon(Icons.my_location_rounded, size: 18),
            label: Text(ready ? 'Find me' : 'Nearest first'),
          ),
      ],
    );
  });
}

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) => ListView.separated(
    physics: const NeverScrollableScrollPhysics(),
    padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
    itemCount: 3,
    separatorBuilder: (_, _) => const SizedBox(height: 10),
    itemBuilder: (_, _) => const Skeleton(height: 190, radius: 16),
  );
}
