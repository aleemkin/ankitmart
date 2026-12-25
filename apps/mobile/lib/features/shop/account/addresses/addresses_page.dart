import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../../core/api/api.dart';
import '../../../../core/text/format.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/common.dart';
import '../../../../core/widgets/feedback.dart';
import '../../../../core/widgets/scoped.dart';
import '../../../../core/widgets/shop_bar.dart';
import '../../../../core/widgets/states.dart';
import '../../../../go.dart';
import '../../location/area_list.dart';
import 'addresses_controller.dart';

/// The customer's saved addresses: add, edit, delete, or choose the default one.
class AddressesPage extends StatelessWidget {
  const AddressesPage({super.key});

  @override
  Widget build(BuildContext context) => Scoped(
    create: AddressesController.new,
    builder: (context, controller) {
      Future<void> openForm([String? id]) async {
        if (await Go.addressForm(id: id) != null) await controller.list.load();
      }

      return Scaffold(
        appBar: ShopBar(title: const Text('Your addresses')),
        body: Obx(() {
          // The login can end while the page is open, such as when the shop blocks the account.
          if (!shopApi.session.loggedIn.value) {
            return const EmptyState(
              icon: Icons.lock_outline_rounded,
              title: 'Log in to see your addresses',
              action: 'Log in',
              onAction: Go.login,
            );
          }
          return ResourceView(
            resource: controller.list,
            skeleton: const _Loading(),
            builder: (context, list) => list.items.isEmpty
                ? EmptyState(
                    lottie: 'location',
                    title: 'No saved addresses yet',
                    message: 'Save your home or office once, and checkout takes a tap.',
                    action: 'Add an address',
                    onAction: openForm,
                  )
                : ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
                    children: [
                      for (final address in list.items)
                        Padding(
                          key: ValueKey(address.id),
                          padding: const EdgeInsets.only(bottom: 12),
                          child: AddressCard(
                            address,
                            controller: controller,
                            onEdit: () => openForm(address.id),
                          ),
                        ),
                      const SizedBox(height: 4),
                      OutlinedButton.icon(
                        onPressed: openForm,
                        icon: const Icon(Icons.add_location_alt_outlined, size: 20),
                        label: const Text('Add an address'),
                      ),
                    ],
                  ),
          );
        }),
      );
    },
  );
}

/// One saved address with what can be done with it.
class AddressCard extends StatelessWidget {
  const AddressCard(this.address, {super.key, required this.controller, required this.onEdit});
  final Address address;
  final AddressesController controller;
  final VoidCallback onEdit;

  Future<void> _makeDefault() async {
    try {
      await controller.makeDefault(address);
    } on ApiProblem catch (problem) {
      showProblem(problem);
    }
  }

  Future<void> _delete() async {
    final sure = await confirmDialog(
      icon: Icons.wrong_location_rounded,
      title: 'Delete this address?',
      message: "Orders you've already placed keep this address.",
      confirm: 'Delete',
      cancel: 'Keep it',
      danger: true,
    );
    if (!sure) return;
    try {
      await controller.delete(address);
      showMessage('Address deleted');
    } on ApiProblem catch (problem) {
      showProblem(problem);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final icon = switch (address.label.toLowerCase()) {
      'home' => Icons.home_rounded,
      'work' => Icons.work_rounded,
      _ => Icons.location_on_rounded,
    };
    return Card(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              spacing: 10,
              children: [
                Container(
                  padding: const EdgeInsets.all(9),
                  decoration: BoxDecoration(color: c.soft, borderRadius: BorderRadius.circular(12)),
                  child: Icon(icon, color: c.onSoft, size: 20),
                ),
                Expanded(
                  child: Text(address.label, style: Theme.of(context).textTheme.titleMedium),
                ),
                if (address.isDefault) const SmallTag('Default'),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              formatAddress(
                line1: address.line1,
                landmark: address.landmark,
                pincode: address.pincode,
              ),
              style: const TextStyle(height: 1.4),
            ),
            const SizedBox(height: 4),
            Text(
              '${address.name} · ${formatPhone(address.phone)}',
              style: TextStyle(fontSize: 13, color: c.ink2),
            ),
            const SizedBox(height: 10),
            const Divider(),
            Wrap(
              children: [
                TextButton(
                  onPressed: onEdit,
                  child: Text('Edit', semanticsLabel: 'Edit ${address.label}'),
                ),
                if (!address.isDefault)
                  BusyButton(plain: true, label: 'Make default', onPressed: _makeDefault),
                BusyButton(plain: true, danger: true, label: 'Delete', onPressed: _delete),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
    children: const [
      Skeleton(height: 168, radius: 18),
      SizedBox(height: 12),
      Skeleton(height: 168, radius: 18),
    ],
  );
}
