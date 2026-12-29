import 'package:flutter/cupertino.dart' show CupertinoIcons;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/login.dart';
import '../../../core/device/links.dart';
import '../../../core/state/delivery_location.dart';
import '../../../core/state/shop.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/feedback.dart';
import '../../../core/widgets/shop_bar.dart';
import '../../../go.dart';
import '../layout/shop_shell.dart';
import 'forget_customer.dart';
import 'menu_card.dart';
import 'profile_card.dart';

/// The Account tab. Everything that doesn't need a login is there for logged-out customers too.
class AccountPage extends StatelessWidget {
  const AccountPage({super.key});

  Future<void> _logout() async {
    final sure = await confirmDialog(
      icon: Icons.logout_rounded,
      title: 'Log out?',
      message: 'Your cart stays on this phone.',
      confirm: 'Log out',
      cancel: 'Stay logged in',
    );
    if (!sure) return;
    await logoutCustomer();
    forgetCustomer();
    showMessage("You're logged out");
    Go.shop();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: ShopBar(title: const Text('Account')),
    body: Obx(() {
      final loggedIn = shopApi.session.loggedIn.value;
      final phone = Shop.to.phone;
      final area = DeliveryLocation.to.area.value;
      return ListView(
        padding: EdgeInsets.fromLTRB(16, 0, 16, 32 + MediaQuery.paddingOf(context).bottom),
        children: [
          if (loggedIn) const ProfileCard() else const LoginInvite(),
          const SizedBox(height: 16),
          if (loggedIn) ...[
            Row(
              spacing: 12,
              children: [
                Expanded(
                  child: _Shortcut(
                    icon: CupertinoIcons.cube_box_fill,
                    label: 'Your orders',
                    onTap: () => Go.shop(tab: ShopTab.orders),
                  ),
                ),
                const Expanded(
                  child: _Shortcut(
                    icon: Icons.home_work_rounded,
                    label: 'Your addresses',
                    onTap: Go.addresses,
                  ),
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
          if (loggedIn) ...[
            const SizedBox(height: 16),
            MenuCard(
              children: [
                MenuRow(icon: Icons.logout_rounded, label: 'Log out', onTap: _logout),
                const MenuRow(
                  icon: Icons.delete_outline_rounded,
                  label: 'Delete my account',
                  danger: true,
                  onTap: Go.deleteAccount,
                ),
              ],
            ),
          ],
          const SizedBox(height: 16),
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

/// One of the two things customers open most here.
class _Shortcut extends StatelessWidget {
  const _Shortcut({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      button: true,
      child: Material(
        color: c.soft,
        borderRadius: BorderRadius.circular(22),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 12, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 12,
              children: [
                Icon(icon, size: 30, color: c.primary),
                Text(
                  label,
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: c.onSoft),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
