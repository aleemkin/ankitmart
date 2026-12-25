import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/scoped.dart';
import '../../../../go.dart';
import '../polling.dart';
import 'delivery_map.dart';
import 'tracking_controller.dart';
import 'tracking_status.dart';

/// On the order's page while it's out for delivery: a small map, and the way to the big one.
class TrackingCard extends StatelessWidget {
  const TrackingCard({super.key, required this.id, required this.onEnded});
  final String id;

  /// The order isn't on its way any more, so the page has to load it again.
  final VoidCallback onEnded;

  @override
  Widget build(BuildContext context) => Scoped<TrackingController>(
    create: () => TrackingController(id, onEnded: onEnded),
    builder: (context, controller) => Polling(
      every: TrackingController.every,
      onTick: controller.load,
      child: Card(
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => Go.tracking(id),
          child: Obx(() {
            final tracking = controller.tracking.data.value;
            final rider = tracking?.sharing ?? false ? tracking!.location : null;
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (rider != null)
                  SizedBox(
                    height: 170,
                    // A tap anywhere opens the big map.
                    child: IgnorePointer(
                      child: DeliveryMap(
                        rider: rider,
                        destination: tracking!.destination,
                        interactive: false,
                      ),
                    ),
                  ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 12, 14),
                  child: Row(
                    spacing: 12,
                    children: [
                      Icon(Icons.delivery_dining_rounded, color: context.colors.primary, size: 28),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 3,
                          children: [
                            Text(
                              'Your order is on its way',
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            if (rider != null)
                              TrackingStatus(controller)
                            else
                              Text(
                                'Follow it on the map',
                                style: TextStyle(color: context.colors.ink2),
                              ),
                          ],
                        ),
                      ),
                      Icon(Icons.chevron_right_rounded, color: context.colors.ink3),
                    ],
                  ),
                ),
              ],
            );
          }),
        ),
      ),
    ),
  );
}
