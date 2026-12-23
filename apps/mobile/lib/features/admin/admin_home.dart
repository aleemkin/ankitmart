import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../core/api.dart';
import '../../core/format.dart';
import '../../core/login.dart';
import '../../core/native.dart';
import '../../core/theme/app_colors.dart';
import '../../core/widgets/feedback.dart';
import '../../core/widgets/scoped.dart';
import '../../core/widgets/states.dart';
import 'deliveries/action_sheet.dart';
import 'deliveries/confirm_sheet.dart';
import 'deliveries/deliveries_controller.dart';
import 'deliveries/deliveries_list.dart';
import 'deliveries/deliveries_map.dart';
import 'deliveries/order_text.dart';
import 'tracking/delivery_tracker.dart';
import 'tracking/sharing_panel.dart';

/// Admin mode: today's deliveries as a list or a map, and sharing the position while delivering.
/// Everything else the admin does is on the website.
class AdminHome extends StatefulWidget {
  const AdminHome({super.key});

  @override
  State<AdminHome> createState() => _AdminHomeState();
}

class _AdminHomeState extends State<AdminHome> {
  late final Worker _session;
  bool _loggingOut = false;

  @override
  void initState() {
    super.initState();
    _session = ever(adminApi.session.loggedIn, (loggedIn) {
      if (loggedIn) return;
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

  Future<void> _logout() => showActionSheet(
    context,
    ConfirmSheet(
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
          appBar: AppBar(
            title: const Text("Today's deliveries"),
            actions: [
              IconButton(
                tooltip: 'Log out',
                onPressed: _logout,
                icon: const Icon(Icons.logout_rounded),
              ),
              const SizedBox(width: 4),
            ],
          ),
          body: SafeArea(
            top: false,
            child: Column(
              children: [
                _Summary(controller),
                const SharingPanel(),
                Expanded(
                  child: Obx(
                    () => controller.showMap.value
                        ? ResourceView(
                            resource: controller.open,
                            refresh: false,
                            builder: (_, _) => DeliveriesMap(controller: controller),
                          )
                        : DeliveriesList(controller: controller),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

/// The day in one line, and the switch between the list and the map.
class _Summary extends StatelessWidget {
  const _Summary(this.controller);
  final DeliveriesController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final c = context.colors;
    final orders = controller.open.data.value;
    final stale = orders != null && controller.open.problem.value != null;
    final cash = (orders ?? const [])
        .where(toCollect)
        .fold(0, (sum, order) => sum + order.amounts.total);
    final map = controller.showMap.value;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 12, 8),
      child: Row(
        spacing: 8,
        children: [
          Expanded(
            child: Text(
              stale
                  ? "Couldn't refresh. This list may be out of date."
                  : [
                      formatDay(indiaToday()),
                      if (orders != null) plural(orders.length, 'open order'),
                      if (cash > 0) '${formatPaise(cash)} to collect',
                    ].join(' · '),
              style: TextStyle(color: stale ? c.danger : c.ink2, height: 1.35),
            ),
          ),
          SegmentedButton<bool>(
            showSelectedIcon: false,
            style: SegmentedButton.styleFrom(
              backgroundColor: c.card,
              side: BorderSide(color: c.border),
              padding: EdgeInsets.zero,
              minimumSize: const Size(48, 44),
            ),
            segments: const [
              ButtonSegment(value: false, icon: Icon(Icons.view_agenda_outlined), tooltip: 'List'),
              ButtonSegment(value: true, icon: Icon(Icons.map_outlined), tooltip: 'Map'),
            ],
            selected: {map},
            onSelectionChanged: (choice) => controller.showMap.value = choice.first,
          ),
        ],
      ),
    );
  });
}
