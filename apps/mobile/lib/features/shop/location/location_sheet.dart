import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/states.dart';
import '../account/close_page.dart';
import 'area_list.dart';
import 'location_controller.dart';
import 'phone_position.dart';

/// Chooses the delivery location, over the page the customer is on. With [welcome] it lies on the
/// shop's tabs until a location is chosen, because what the shop sells depends on it.
class LocationSheet extends StatelessWidget {
  const LocationSheet({super.key, this.reason, this.welcome = false});

  /// Why it opened, if the customer didn't open it.
  final String? reason;
  final bool welcome;

  static Future<void> show(BuildContext context, {String? reason}) => showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: false,
    backgroundColor: Colors.transparent,
    builder: (context) => Padding(
      // Above the keyboard.
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: LocationSheet(reason: reason),
    ),
  );

  @override
  Widget build(BuildContext context) => Scoped(
    create: () => LocationController(
      onChosen: () {
        if (!welcome) closePage<void>(context);
      },
    ),
    builder: (context, controller) => Material(
      color: context.colors.background,
      borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      clipBehavior: Clip.antiAlias,
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _Title(closable: !welcome),
            Flexible(
              child: ListView(
                shrinkWrap: true,
                padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
                keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                children: [
                  if (reason case final reason?) ...[
                    Notice(icon: Icons.near_me_outlined, message: reason),
                    const SizedBox(height: 16),
                  ],
                  _NotServed(controller),
                  _Finder(controller),
                  SavedPlaces(controller),
                  AreaList(controller),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class _Title extends StatelessWidget {
  const _Title({required this.closable});
  final bool closable;

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.fromLTRB(20, closable ? 8 : 18, 8, 8),
    child: Row(
      children: [
        Expanded(
          child: Semantics(
            header: true,
            child: Text('Where should we deliver?', style: Theme.of(context).textTheme.titleLarge),
          ),
        ),
        if (closable)
          IconButton(
            tooltip: 'Close',
            onPressed: () => closePage<void>(context),
            icon: const Icon(Icons.close_rounded),
          ),
      ],
    ),
  );
}

/// The pincode they asked for isn't one of ours. The search stays below it, to try another.
class _NotServed extends StatelessWidget {
  const _NotServed(this.controller);
  final LocationController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final pincode = controller.notServed.value;
    if (pincode == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Notice(
        tone: NoticeTone.warning,
        icon: Icons.location_off_outlined,
        title: "We don't deliver to $pincode yet",
        message:
            "We're a local shop and deliver to a few areas nearby. Try another pincode, such as "
            'where you work or a family member lives.',
      ),
    );
  });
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
      const SizedBox(height: 12),
      Obx(
        () => Semantics(
          // Its own place for screen readers, not joined with the button above.
          container: true,
          child: TextField(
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
