import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api.dart';
import '../../../core/delivery_location.dart';
import '../../../core/links.dart';
import '../../../core/login.dart';
import '../../../core/shop.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/look_controller.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/feedback.dart';
import '../../../go.dart';
import '../layout/shop_shell.dart';
import 'menu_card.dart';
import 'profile_card.dart';

/// The Account tab. Everything that doesn't need a login is there for logged-out customers too.
class AccountPage extends StatelessWidget {
  const AccountPage({super.key});

  Future<void> _logout() async {
    final sure = await confirmDialog(
      title: 'Log out?',
      message: 'Your cart stays on this phone.',
      confirm: 'Log out',
      cancel: 'Stay logged in',
    );
    if (!sure) return;
    await logoutCustomer();
    showMessage("You're logged out");
    Go.shop();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Account')),
    body: Obx(() {
      final loggedIn = shopApi.session.loggedIn.value;
      final phone = Shop.to.phone;
      final area = DeliveryLocation.to.area.value;
      final choice = LookController.to.choice.value;
      final look = LookController.to.look.value;
      return ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
        children: [
          if (loggedIn) const ProfileCard() else const LoginInvite(),
          const SizedBox(height: 16),
          if (loggedIn) ...[
            MenuCard(
              children: [
                MenuRow(
                  icon: Icons.receipt_long_outlined,
                  label: 'Your orders',
                  onTap: () => Go.shop(tab: ShopTab.orders),
                ),
                const MenuRow(
                  icon: Icons.home_outlined,
                  label: 'Your addresses',
                  onTap: Go.addresses,
                ),
              ],
            ),
            const SizedBox(height: 16),
          ],
          MenuCard(
            children: [
              MenuRow(
                icon: Icons.location_on_outlined,
                label: 'Delivery location',
                detail: area == null
                    ? 'Choose where we deliver'
                    : area.area.isEmpty
                    ? area.pincode
                    : '${area.area}, ${area.pincode}',
                onTap: Go.location,
              ),
              MenuRow(
                icon: Icons.palette_outlined,
                label: 'App theme',
                detail: choice?.label ?? 'Follows the festivals (${look.label} now)',
                onTap: Go.look,
              ),
              if (phone != null)
                MenuRow(
                  icon: Icons.call_outlined,
                  label: 'Call the shop',
                  onTap: () => callPhone(phone),
                ),
              const MenuRow(
                icon: Icons.shield_outlined,
                label: 'Privacy policy',
                onTap: Go.privacy,
              ),
            ],
          ),
          const SizedBox(height: 24),
          if (loggedIn) ...[
            BusyButton(
              outlined: true,
              icon: Icons.logout_rounded,
              label: 'Log out',
              onPressed: _logout,
            ),
            const SizedBox(height: 12),
            Center(
              child: TextButton(
                onPressed: Go.deleteAccount,
                style: TextButton.styleFrom(foregroundColor: context.colors.danger),
                child: const Text('Delete my account'),
              ),
            ),
          ],
          Center(
            child: TextButton(
              onPressed: Go.adminLogin,
              style: TextButton.styleFrom(
                foregroundColor: context.colors.ink3,
                textStyle: Theme.of(context).textTheme.bodySmall,
              ),
              child: const Text('Shop admin login'),
            ),
          ),
        ],
      );
    }),
  );
}
