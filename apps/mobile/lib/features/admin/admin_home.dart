import 'dart:async';

import 'package:flutter/cupertino.dart' show CupertinoIcons;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../core/api/api.dart';
import '../../core/api/login.dart';
import '../../core/device/native.dart';
import '../../core/text/format.dart';
import '../../core/theme/app_colors.dart';
import '../../core/widgets/feedback.dart';
import '../../core/widgets/floating_nav_bar.dart';
import '../../core/widgets/scoped.dart';
import '../../core/widgets/states.dart';
import '../../go.dart';
import 'deliveries/deliveries_controller.dart';
import 'deliveries/deliveries_list.dart';
import 'deliveries/deliveries_map.dart';
import 'deliveries/order_text.dart';
import 'order/action_sheet.dart';
import 'order/confirm_sheet.dart';
import 'tracking/delivery_tracker.dart';
import 'tracking/sharing_panel.dart';
import 'website_page.dart';

enum AdminTab {
  deliveries(
    "Today's deliveries",
    'Deliveries',
    CupertinoIcons.cube_box,
    CupertinoIcons.cube_box_fill,
  ),
  map('Delivery map', 'Map', CupertinoIcons.map, CupertinoIcons.map_fill),
  done('Done today', 'Done', CupertinoIcons.checkmark_circle, CupertinoIcons.checkmark_circle_fill),

  /// Not a page here: it opens the website's admin panel over this one.
  website('Admin website', 'Admin website', CupertinoIcons.globe, CupertinoIcons.globe);

  const AdminTab(this.title, this.label, this.icon, this.selectedIcon);
  final String title, label;
  final IconData icon, selectedIcon;
}

final _tabs = [
  for (final tab in AdminTab.values)
    NavTab(key: ValueKey(tab), label: tab.label, icon: NavTab.icons(tab.icon, tab.selectedIcon)),
];

/// Admin mode, in tabs: today's deliveries, the same on a map, and what's done.
/// The last button opens the website, for everything else the admin does. The position is shared while delivering, whichever tab is open.
class AdminHome extends StatefulWidget {
  const AdminHome({super.key});

  @override
  State<AdminHome> createState() => _AdminHomeState();
}

class _AdminHomeState extends State<AdminHome> {
  late final Worker _session;
  bool _loggingOut = false;
  AdminTab _tab = AdminTab.deliveries;

  @override
  void initState() {
    super.initState();
    _session = ever(adminApi.session.loggedIn, (loggedIn) {
      if (loggedIn) return;
      unawaited(forgetWebsite());
      // app.dart shows the shop again. Pages still open on top of it are the admin's.
      Get.until((route) => route.isFirst);
      if (!_loggingOut) showMessage('Your admin login has ended. Please log in again.');
    });
  }

  @override
  void dispose() {
    _session.dispose();
    super.dispose();
  }

  void _open(int chosen) {
    final tab = AdminTab.values[chosen];
    if (tab == AdminTab.website) {
      unawaited(Go.adminWebsite());
    } else {
      setState(() => _tab = tab);
    }
  }

  Future<void> _logout() => showActionSheet(
    context,
    ConfirmSheet(
      icon: Icons.logout_rounded,
      title: 'Log out of admin mode?',
      message: DeliveryTracker.to.isActive
          ? 'This phone stops sharing your location, and the app shows the shop again.'
          : 'The app shows the shop again.',
      confirm: 'Log out',
      onConfirm: (_) async {
        _loggingOut = true;
        await DeliveryTracker.to.stop(); // needs the login, so it comes first
        await logoutAdmin();
      },
    ),
  );

  @override
  Widget build(BuildContext context) => Obx(
    () => PopScope(
      // Going back from here would close the app, and the sharing with it.
      canPop: !DeliveryTracker.to.isActive,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) Native.moveToBack();
      },
      child: Scoped<DeliveriesController>(
        create: DeliveriesController.new,
        builder: (context, controller) => Scaffold(
          extendBody: true,
          appBar: AppBar(
            toolbarHeight: 60,
            title: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(_tab.title),
                Text(
                  formatDay(indiaToday()),
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                    letterSpacing: 0,
                    color: context.colors.ink2,
                  ),
                ),
              ],
            ),
            actions: [
              IconButton(
                tooltip: 'Log out',
                onPressed: _logout,
                icon: Icon(Icons.logout_rounded, size: 22, color: context.colors.ink2),
              ),
              const SizedBox(width: 4),
            ],
          ),
          body: Column(
            children: [
              _Stale(controller),
              SharingPanel(onlyWhileActive: _tab != AdminTab.deliveries),
              Expanded(
                child: switch (_tab) {
                  AdminTab.deliveries => DeliveriesList(controller: controller),
                  AdminTab.map => ResourceView(
                    resource: controller.open,
                    refresh: false,
                    builder: (_, _) => DeliveriesMap(controller: controller),
                  ),
                  AdminTab.done => DoneList(controller: controller),
                  AdminTab.website => const SizedBox.shrink(), // never the open tab
                },
              ),
            ],
          ),
          bottomNavigationBar: FloatingNavBar(tabs: _tabs, current: _tab.index, onSelected: _open),
        ),
      ),
    ),
  );
}

/// Said above the old orders when the new ones couldn't be loaded.
class _Stale extends StatelessWidget {
  const _Stale(this.controller);
  final DeliveriesController controller;

  @override
  Widget build(BuildContext context) => Obx(
    () => controller.open.data.value != null && controller.open.problem.value != null
        ? const Padding(
            padding: EdgeInsets.fromLTRB(16, 12, 16, 0),
            child: Notice(
              tone: NoticeTone.warning,
              icon: Icons.cloud_off_rounded,
              message: "Couldn't refresh. This may be out of date.",
            ),
          )
        : const SizedBox.shrink(),
  );
}
