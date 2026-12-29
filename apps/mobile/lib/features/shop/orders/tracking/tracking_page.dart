import 'package:ankitmart_api/ankitmart_api.dart' hide OrderPage;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../../core/api/api.dart';
import '../../../../core/device/links.dart';
import '../../../../core/state/shop.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/common.dart';
import '../../../../core/widgets/scoped.dart';
import '../../../../core/widgets/shop_bar.dart';
import '../../../../core/widgets/states.dart';
import '../login_invite.dart';
import '../polling.dart';
import 'delivery_map.dart';
import 'tracking_controller.dart';
import 'tracking_status.dart';

/// Follows the delivery person on a map while the order is out for delivery.
class TrackingPage extends StatelessWidget {
  const TrackingPage({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: ShopBar(title: const Text('Track your order')),
    body: Scoped<TrackingController>(
      create: () => TrackingController(id),
      builder: (context, controller) => Polling(
        every: TrackingController.every,
        onTick: controller.load,
        active: () => controller.ended.value == null,
        child: Obx(() {
          if (!shopApi.session.loggedIn.value) {
            return const LoginInvite(message: 'Log in to follow your order.');
          }
          final ended = controller.ended.value;
          if (ended != null) return _Ended(ended);
          return ResourceView<Tracking>(
            resource: controller.tracking,
            refresh: false,
            builder: (context, tracking) => _Live(controller, tracking),
          );
        }),
      ),
    ),
  );
}

class _Live extends StatelessWidget {
  const _Live(this.controller, this.tracking);
  final TrackingController controller;
  final Tracking tracking;

  @override
  Widget build(BuildContext context) {
    final rider = tracking.sharing ? tracking.location : null;
    if (rider == null) {
      return Obx(() {
        final phone = Shop.to.phone;
        return EmptyState(
          lottie: 'delivery',
          title: 'No location right now',
          message: 'Your order is on its way. $mapLater',
          action: phone == null ? null : 'Call the shop',
          onAction: phone == null ? null : () => callPhone(phone),
        );
      });
    }
    return Column(
      children: [
        Expanded(
          child: DeliveryMap(rider: rider, destination: tracking.destination),
        ),
        Container(
          width: double.infinity,
          decoration: BoxDecoration(color: context.colors.card),
          child: SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                spacing: 10,
                children: [
                  Text('Your order is on its way', style: Theme.of(context).textTheme.titleMedium),
                  Text(
                    'They may stop at other addresses first.',
                    style: TextStyle(color: context.colors.ink2),
                  ),
                  TrackingStatus(controller),
                  const CallShopButton(),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// There's nothing left to follow. Says why.
class _Ended extends StatelessWidget {
  const _Ended(this.status);
  final OrderStatus status;

  @override
  Widget build(BuildContext context) {
    final (picture, title, message) = switch (status) {
      OrderStatus.delivered => (
        'all-done',
        'Your order was delivered',
        'Thank you for shopping with us.',
      ),
      OrderStatus.cancelled => (
        'empty-box',
        'This order was cancelled',
        "There's nothing to track any more.",
      ),
      _ => (
        'delivery',
        'Not on its way yet',
        "You can track your order once it's out for delivery.",
      ),
    };
    return EmptyState(
      lottie: picture,
      title: title,
      message: message,
      action: 'See the order',
      onAction: () => Get.back<void>(),
    );
  }
}
