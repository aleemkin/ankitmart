import 'package:flutter/cupertino.dart' show CupertinoIcons;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/state/delivery_location.dart';
import '../../../core/widgets/floating_nav_bar.dart';
import '../account/account_page.dart';
import '../cart/cart_bar.dart';
import '../home/categories_page.dart';
import '../home/home_page.dart';
import '../location/location_sheet.dart';
import '../orders/orders_page.dart';
import 'home_icon.dart';

enum ShopTab {
  home('Home', null, null),
  categories('Categories', CupertinoIcons.square_grid_2x2, CupertinoIcons.square_grid_2x2_fill),
  orders('Orders', CupertinoIcons.cube_box, CupertinoIcons.cube_box_fill),
  account('Account', CupertinoIcons.person, CupertinoIcons.person_fill);

  const ShopTab(this.label, this.icon, this.selectedIcon);
  final String label;

  /// Null for home, which has its own drawing (HomeIcon).
  final IconData? icon, selectedIcon;
}

/// The shop's four tabs. Shopping needs a delivery location, so the first two ask for it until one
/// is set; orders and the account open without one.
class ShopShell extends StatelessWidget {
  const ShopShell({super.key});

  static final tab = ShopTab.home.obs;

  static final _tabs = [
    for (final tab in ShopTab.values)
      NavTab(
        key: ValueKey(tab),
        label: tab.label,
        icon: switch ((tab.icon, tab.selectedIcon)) {
          (final off?, final on?) => NavTab.icons(off, on),
          _ => (shown, color) => HomeIcon(filled: shown, color: color),
        },
      ),
  ];

  @override
  Widget build(BuildContext context) => Obx(() {
    final current = tab.value;
    final located = DeliveryLocation.to.area.value != null;
    final shopping = current == ShopTab.home || current == ShopTab.categories;
    return PopScope(
      canPop: current == ShopTab.home,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) tab.value = ShopTab.home;
      },
      child: Scaffold(
        // The page goes on behind the floating bar. Its bottom padding (MediaQuery) is the bar's
        // height, which each page leaves free at its end.
        extendBody: true,
        body: Stack(
          children: [
            IndexedStack(
              index: current.index,
              children: [
                for (final (index, page) in [
                  const HomePage(),
                  const CategoriesPage(),
                  const OrdersPage(),
                  const AccountPage(),
                ].indexed)
                  // Animations of the hidden tabs stand still, which saves battery.
                  TickerMode(enabled: index == current.index, child: page),
              ],
            ),
            if (shopping && !located) const Positioned.fill(child: _AskLocation()),
          ],
        ),
        bottomNavigationBar: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (shopping && located) const CartBar(),
            FloatingNavBar(
              tabs: _tabs,
              current: current.index,
              onSelected: (chosen) => tab.value = ShopTab.values[chosen],
            ),
          ],
        ),
      ),
    );
  });
}

/// Dims the shop and asks where to deliver, until that's known. The tabs below stay in reach.
class _AskLocation extends StatelessWidget {
  const _AskLocation();

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, box) => Stack(
      alignment: Alignment.bottomCenter,
      children: [
        const ModalBarrier(dismissible: false, color: Colors.black54),
        ConstrainedBox(
          constraints: BoxConstraints(maxHeight: box.maxHeight * 0.86),
          child: const LocationSheet(welcome: true),
        ),
      ],
    ),
  );
}
