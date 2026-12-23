import 'package:ankitmart_api/ankitmart_api.dart' hide LatLng;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/states.dart';
import '../tracking/location_source.dart';
import 'deliveries_controller.dart';
import 'delivery_card.dart';

/// Today's deliveries as cards, and those already done below them.
class DeliveriesList extends StatelessWidget {
  const DeliveriesList({super.key, required this.controller});
  final DeliveriesController controller;

  @override
  Widget build(BuildContext context) => ResourceView<List<AdminOrder>>(
    resource: controller.open,
    skeleton: const _Loading(),
    builder: (context, _) => Obx(() {
      final orders = controller.orders;
      final done = controller.done;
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
          _SortLine(controller),
          for (final order in orders)
            DeliveryCard(key: ValueKey(order.id), order: order, metres: metresTo(order, here)),
        ],
        if (done.isNotEmpty) ...[
          Padding(
            padding: const EdgeInsets.only(top: 12),
            child: Semantics(
              header: true,
              child: Text('Done (${done.length})', style: Theme.of(context).textTheme.titleLarge),
            ),
          ),
          for (final order in done) DeliveryCard(key: ValueKey(order.id), order: order),
        ],
      ];
      return ListView.separated(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 32),
        itemCount: rows.length,
        separatorBuilder: (_, _) => const SizedBox(height: 12),
        itemBuilder: (_, index) => rows[index],
      );
    }),
  );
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
    padding: const EdgeInsets.fromLTRB(16, 4, 16, 32),
    itemCount: 3,
    separatorBuilder: (_, _) => const SizedBox(height: 12),
    itemBuilder: (_, _) => const Skeleton(height: 230, radius: 18),
  );
}
