import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/delivery_location.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/common.dart';
import '../account/rules.dart';
import 'location_controller.dart';

/// The customer's saved addresses, as places to deliver to. Nothing while there are none.
class SavedPlaces extends StatelessWidget {
  const SavedPlaces(this.controller, {super.key});
  final LocationController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final addresses = controller.saved.list.data.value?.items ?? const [];
    final checking = controller.checking.value;
    if (addresses.isEmpty) return const SizedBox.shrink();
    return _Places(
      title: 'Your saved addresses',
      children: [
        for (final address in addresses)
          PlaceRow(
            icon: Icons.home_outlined,
            title: address.label,
            detail: '${address.line1}, ${address.pincode}',
            onTap: checking ? null : () => controller.choose(address.pincode),
          ),
      ],
    );
  });
}

/// The areas the shop delivers to: a few at first, all on request, or those that match the search.
/// A pincode that isn't among them gets a button to check it.
class AreaList extends StatefulWidget {
  const AreaList(this.controller, {super.key});
  final LocationController controller;

  @override
  State<AreaList> createState() => _AreaListState();
}

class _AreaListState extends State<AreaList> {
  static const _few = 5;
  bool _all = false;

  @override
  Widget build(BuildContext context) => Obx(() {
    final controller = widget.controller;
    final query = controller.query.value;
    final matches = controller.matches;
    final loaded = controller.areas.data.value;
    final loading = controller.areas.loading.value;
    final checking = controller.checking.value;
    final current = DeliveryLocation.to.area.value?.pincode;

    final noAreas = loaded != null && loaded.items.isEmpty;
    final unlisted = matches.isEmpty && !noAreas;
    final canCheck = unlisted && Rules.isPincode(query);
    final folded = query.isEmpty && !_all && matches.length > _few;

    return _Places(
      title: query.isEmpty
          ? 'Areas we deliver to'
          : matches.isEmpty
          ? null
          : 'Matching areas we deliver to',
      children: [
        for (final area in folded ? matches.take(_few) : matches)
          PlaceRow(
            icon: Icons.location_on_outlined,
            title: area.area,
            detail: area.code,
            current: area.code == current,
            onTap: checking ? null : () => controller.choose(area.code),
          ),
        if (query.isEmpty && matches.length > _few)
          _TextRow(
            _all ? 'Show less' : 'View ${matches.length - _few} more',
            onTap: () => setState(() => _all = !_all),
          ),
        if (noAreas)
          const Padding(
            padding: EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 12,
              children: [
                Text("We're not delivering anywhere right now. Please check back later."),
                CallShopButton(),
              ],
            ),
          ),
        if (canCheck)
          _TextRow(
            checking ? 'Checking…' : 'Check pincode $query',
            onTap: checking ? null : () => controller.choose(query),
          )
        else if (unlisted)
          Padding(
            padding: const EdgeInsets.all(16),
            child: Text(
              loaded != null
                  ? 'No area by that name. Try your 6-digit pincode.'
                  : loading
                  ? 'Loading areas…'
                  : "Couldn't load our areas. Type your 6-digit pincode instead.",
              style: TextStyle(color: context.colors.ink2, height: 1.4),
            ),
          ),
        if (loaded == null && !loading) _TextRow('Try again', onTap: controller.areas.load),
      ],
    );
  });
}

/// A titled white box with one row per place.
class _Places extends StatelessWidget {
  const _Places({required this.title, required this.children});
  final String? title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 24),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (title != null)
          Padding(
            padding: const EdgeInsets.only(left: 4, bottom: 8),
            child: Text(
              title!,
              style: TextStyle(fontWeight: FontWeight.w700, color: context.colors.ink2),
            ),
          ),
        Card(
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final (index, child) in children.indexed) ...[
                if (index > 0) const Divider(),
                child,
              ],
            ],
          ),
        ),
      ],
    ),
  );
}

/// One place to deliver to: its name, and its address or pincode below.
class PlaceRow extends StatelessWidget {
  const PlaceRow({
    super.key,
    required this.icon,
    required this.title,
    required this.detail,
    required this.onTap,
    this.current = false,
  });

  final IconData icon;
  final String title, detail;
  final VoidCallback? onTap;
  final bool current;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
          spacing: 12,
          children: [
            Icon(icon, size: 22, color: c.primary),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text(
                    detail,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 13, color: c.ink2),
                  ),
                ],
              ),
            ),
            if (current) const SmallTag('Current'),
          ],
        ),
      ),
    );
  }
}

/// A word that marks one item of a list, such as "Current" or "Default".
class SmallTag extends StatelessWidget {
  const SmallTag(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
    decoration: BoxDecoration(color: context.colors.soft, borderRadius: BorderRadius.circular(8)),
    child: Text(
      text,
      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: context.colors.onSoft),
    ),
  );
}

class _TextRow extends StatelessWidget {
  const _TextRow(this.text, {required this.onTap});
  final String text;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => TextButton(
    onPressed: onTap,
    style: TextButton.styleFrom(
      minimumSize: const Size(44, 50),
      alignment: Alignment.centerLeft,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      shape: const RoundedRectangleBorder(),
    ),
    child: Text(text),
  );
}
