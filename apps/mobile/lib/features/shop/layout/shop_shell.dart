import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/delivery_location.dart';
import '../account/account_page.dart';
import '../cart/cart_bar.dart';
import '../home/categories_page.dart';
import '../home/home_page.dart';
import '../location/location_sheet.dart';
import '../orders/orders_page.dart';

enum ShopTab {
  home('Home', Icons.home_outlined, Icons.home_rounded),
  categories('Categories', Icons.grid_view_outlined, Icons.grid_view_rounded),
  orders('Orders', Icons.receipt_long_outlined, Icons.receipt_long_rounded),
  account('Account', Icons.person_outline_rounded, Icons.person_rounded);

  const ShopTab(this.label, this.icon, this.selectedIcon);
  final String label;
  final IconData icon, selectedIcon;
}

/// The shop's four tabs. Shopping needs a delivery location, so the first two ask for it until one
/// is set; orders and the account open without one.
class ShopShell extends StatelessWidget {
  const ShopShell({super.key});

  static final tab = ShopTab.home.obs;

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
            NavigationBar(
              height: 66,
              selectedIndex: current.index,
              onDestinationSelected: (index) => tab.value = ShopTab.values[index],
              destinations: [
                for (final tab in ShopTab.values)
                  NavigationDestination(
                    icon: Icon(tab.icon),
                    selectedIcon: Icon(tab.selectedIcon),
                    label: tab.label,
                  ),
              ],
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
