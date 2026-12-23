import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import 'orders_controller.dart';
import 'status_badge.dart';

/// One order in the list: its status, pictures of what's in it, the total and when it comes.
class OrderCard extends StatelessWidget {
  const OrderCard({super.key, required this.order, required this.onTap});
  final Order order;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final slot = order.delivery.slot;
    final payment = paymentLine(order);
    final more = order.items.length - 4;
    return MergeSemantics(
      child: Card(
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 10, 14),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 10,
                    children: [
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Text(order.orderNo, style: const TextStyle(fontWeight: FontWeight.w800)),
                          StatusBadge(order.status),
                          if (order.delivery.type == DeliveryType.express) const _Express(),
                        ],
                      ),
                      Row(
                        spacing: 6,
                        children: [
                          for (final item in order.items.take(4))
                            _Thumb(child: NetImage(item.image)),
                          if (more > 0)
                            _Thumb(
                              child: Center(
                                child: Text(
                                  '+$more',
                                  textScaler: TextScaler.noScaling,
                                  semanticsLabel: 'and $more more',
                                  style: TextStyle(
                                    color: c.ink2,
                                    fontWeight: FontWeight.w800,
                                    fontSize: 13,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                      Text.rich(
                        TextSpan(
                          children: [
                            TextSpan(
                              text: formatPaise(order.amounts.total),
                              style: TextStyle(
                                color: c.ink,
                                fontWeight: FontWeight.w700,
                                fontFeatures: tabular,
                              ),
                            ),
                            TextSpan(
                              text: slot == null
                                  ? ' · Placed ${formatDateTime(order.createdAt)}'
                                  : ' · ${formatDay(slot.date)}, ${slot.label}',
                            ),
                          ],
                        ),
                        style: TextStyle(color: c.ink2, fontSize: 13.5),
                      ),
                      if (payment != null)
                        Text(
                          payment,
                          style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5),
                        ),
                    ],
                  ),
                ),
                Icon(Icons.chevron_right_rounded, color: c.ink3),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Express extends StatelessWidget {
  const _Express();

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Icon(Icons.bolt_rounded, size: 16, color: context.colors.offer),
      Text(
        'Express',
        style: TextStyle(color: context.colors.offer, fontWeight: FontWeight.w800, fontSize: 12.5),
      ),
    ],
  );
}

class _Thumb extends StatelessWidget {
  const _Thumb({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) => Container(
    width: 42,
    height: 42,
    padding: const EdgeInsets.all(3),
    decoration: BoxDecoration(color: context.colors.tile, borderRadius: BorderRadius.circular(10)),
    child: child,
  );
}
