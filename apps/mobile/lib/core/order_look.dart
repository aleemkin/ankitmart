import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/cupertino.dart' show CupertinoIcons;
import 'package:flutter/material.dart';

import 'theme/app_colors.dart';

/// The picture of each step, the same in the shop and in admin mode.
IconData statusIcon(OrderStatus status) => switch (status) {
  OrderStatus.placed || OrderStatus.unknownDefaultOpenApi => CupertinoIcons.bag_fill,
  OrderStatus.confirmed => CupertinoIcons.hand_thumbsup_fill,
  OrderStatus.packed => CupertinoIcons.cube_box_fill,
  OrderStatus.outForDelivery => Icons.electric_moped_rounded,
  OrderStatus.delivered => CupertinoIcons.checkmark_circle_fill,
  OrderStatus.cancelled => CupertinoIcons.xmark_circle_fill,
};

/// The colours of a status. Always beside its name or icon, never colour alone.
({Color background, Color foreground}) statusColors(AppColors c, OrderStatus status) =>
    switch (status) {
      OrderStatus.confirmed || OrderStatus.packed => (background: c.soft, foreground: c.onSoft),
      OrderStatus.outForDelivery => (background: c.warningSoft, foreground: c.warning),
      OrderStatus.delivered => (background: c.successSoft, foreground: c.success),
      OrderStatus.cancelled => (background: c.dangerSoft, foreground: c.danger),
      _ => (background: c.tile, foreground: c.ink),
    };
