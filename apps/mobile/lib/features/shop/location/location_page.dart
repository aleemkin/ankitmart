import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:lottie/lottie.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/states.dart';
import '../account/close_page.dart';
import 'area_list.dart';
import 'location_controller.dart';
import 'phone_position.dart';

/// Chooses the delivery location. What the shop sells depends on the area, so with [welcome] it
/// takes the place of the shop's tabs until one is chosen; otherwise it's a page to change it.
class LocationPage extends StatelessWidget {
  const LocationPage({super.key, this.reason, this.welcome = false});

  /// Why it opened, if the customer didn't open it.
  final String? reason;
  final bool welcome;

  @override
  Widget build(BuildContext context) => Scoped(
    create: () => LocationController(
      onChosen: () {
        if (!welcome) closePage<void>(context);
      },
    ),
    // Without an app bar the status bar would keep the white icons of the home page's header.
    builder: (context, controller) => AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.dark,
      child: Scaffold(
        appBar: welcome ? null : AppBar(title: const Text('Change location')),
        body: SafeArea(
          child: Obx(() {
            final pincode = controller.notServed.value;
            if (pincode != null) {
              return EmptyState(
                icon: Icons.location_off_outlined,
                title: "We don't deliver to $pincode yet",
                message:
                    "We're a local shop and deliver to a few areas nearby. Try another pincode, "
                    'such as where you work or a family member lives.',
                action: 'Try another location',
                onAction: () {
                  controller.clearSearch();
                  controller.notServed.value = null;
                },
              );
            }
            return ListView(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              children: [
                if (welcome) const _Welcome(),
                if (reason case final reason?) ...[
                  Notice(icon: Icons.near_me_outlined, message: reason),
                  const SizedBox(height: 16),
                ],
                _Finder(controller),
                SavedPlaces(controller),
                AreaList(controller),
              ],
            );
          }),
        ),
      ),
    ),
  );
}

class _Welcome extends StatelessWidget {
  const _Welcome();

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 24),
    child: Column(
      children: [
        ExcludeSemantics(
          child: Lottie.asset(
            'assets/lottie/location.json',
            height: 150,
            animate: !MediaQuery.disableAnimationsOf(context),
          ),
        ),
        const SizedBox(height: 8),
        Semantics(
          header: true,
          child: Text(
            'Welcome to Ankitmart',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.headlineSmall,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          'Please provide your delivery location to see products available in your area.',
          textAlign: TextAlign.center,
          style: TextStyle(color: context.colors.ink2, height: 1.4),
        ),
      ],
    ),
  );
}

/// The two ways to start: the phone's position, or typing an area or pincode.
class _Finder extends StatelessWidget {
  const _Finder(this.controller);
  final LocationController controller;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Obx(
        () => BusyButton(
          icon: Icons.my_location_rounded,
          label: controller.detecting.value ? 'Finding you…' : 'Detect my location',
          onPressed: controller.checking.value ? null : controller.detect,
        ),
      ),
      Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Row(
          spacing: 12,
          children: [
            const Expanded(child: Divider()),
            Text('or', style: TextStyle(color: context.colors.ink3)),
            const Expanded(child: Divider()),
          ],
        ),
      ),
      Obx(
        () => TextField(
          controller: controller.search,
          textInputAction: TextInputAction.search,
          autofillHints: const [AutofillHints.postalCode],
          onChanged: controller.type,
          onSubmitted: (_) => controller.submit(),
          decoration: InputDecoration(
            hintText: 'Search area or pincode',
            prefixIcon: const Icon(Icons.search_rounded),
            suffixIcon: controller.query.value.isEmpty
                ? null
                : IconButton(
                    tooltip: 'Clear search',
                    onPressed: controller.clearSearch,
                    icon: const Icon(Icons.close_rounded),
                  ),
          ),
        ),
      ),
      Obx(() {
        final problem = controller.problem.value;
        if (problem == null) return const SizedBox.shrink();
        return Padding(
          padding: const EdgeInsets.only(top: 10),
          child: PositionProblemText(problem),
        );
      }),
    ],
  );
}
