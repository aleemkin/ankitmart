import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import 'orders_controller.dart';

/// One order in the list, on as little height as it needs: what's in it, when it
/// comes and what it costs. Where it is now is on its own page.
class OrderCard extends StatelessWidget {
  const OrderCard({super.key, required this.order, required this.onTap});
  final Order order;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final slot = order.delivery.slot;
    final express = order.delivery.type == DeliveryType.express;
    final payment = paymentLine(order);
    return MergeSemantics(
      child: Material(
        color: c.card,
        borderRadius: BorderRadius.circular(18),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(11, 10, 13, 10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 9,
              children: [
                Row(
                  spacing: 12,
                  children: [
                    _Picture(order.items),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        spacing: 2,
                        children: [
                          Text(
                            order.items.map((item) => item.name).join(', '),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
                          ),
                          Text.rich(
                            TextSpan(
                              children: [
                                if (express)
                                  TextSpan(
                                    text: 'Express  ',
                                    style: TextStyle(color: c.offer, fontWeight: FontWeight.w700),
                                  ),
                                TextSpan(
                                  text: slot == null
                                      ? formatDateTime(order.createdAt)
                                      : '${formatDay(slot.date)}, ${slot.label}',
                                ),
                              ],
                            ),
                            style: TextStyle(color: c.ink2, fontSize: 12),
                          ),
                          if (payment != null)
                            Text(
                              payment,
                              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
                            ),
                        ],
                      ),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      spacing: 3,
                      children: [
                        Text(
                          formatPaise(order.amounts.total),
                          style: TextStyle(
                            color: c.ink,
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            fontFeatures: tabular,
                          ),
                        ),
                        Text(order.orderNo, style: TextStyle(color: c.ink3, fontSize: 11)),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// The first item's picture, and how many other items there are.
class _Picture extends StatelessWidget {
  const _Picture(this.items);
  final List<OrderItem> items;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final more = items.length - 1;
    return SizedBox.square(
      dimension: 44,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(color: c.tile, borderRadius: BorderRadius.circular(12)),
            child: NetImage(items.firstOrNull?.image),
          ),
          if (more > 0)
            Positioned(
              right: -5,
              bottom: -4,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(
                  color: c.primary,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: c.card, width: 1.5),
                ),
                child: Text(
                  '+$more',
                  textScaler: TextScaler.noScaling,
                  semanticsLabel: 'and $more more',
                  style: TextStyle(color: c.onPrimary, fontWeight: FontWeight.w800, fontSize: 11),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
