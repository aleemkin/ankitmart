import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../../core/theme/app_colors.dart';
import '../catalog_data.dart';
import '../product_photo.dart';

/// Every category in a row to swipe through, so another one is always a tap away.
class CategorySwitcher extends StatelessWidget {
  const CategorySwitcher({super.key, required this.slug});
  final RxString slug;

  @override
  Widget build(BuildContext context) => Obx(() {
    final categories = Categories.to.all.data.value ?? const <Category>[];
    if (categories.length < 2) return const SizedBox.shrink();
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: context.colors.border)),
      ),
      // Not a lazy list: the open category has to be there to scroll to.
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(8, 2, 8, 0),
        child: Row(
          children: [
            for (final category in categories)
              _Item(
                key: ValueKey(category.id),
                category: category,
                current: category.slug == slug.value,
                onTap: () => slug.value = category.slug,
              ),
          ],
        ),
      ),
    );
  });
}

class _Item extends StatefulWidget {
  const _Item({super.key, required this.category, required this.current, required this.onTap});
  final Category category;
  final bool current;
  final VoidCallback onTap;

  @override
  State<_Item> createState() => _ItemState();
}

class _ItemState extends State<_Item> {
  @override
  void initState() {
    super.initState();
    if (widget.current) _centre();
  }

  @override
  void didUpdateWidget(_Item old) {
    super.didUpdateWidget(old);
    if (widget.current && !old.current) _centre();
  }

  void _centre() => WidgetsBinding.instance.addPostFrameCallback((_) {
    if (!mounted) return;
    Scrollable.ensureVisible(
      context,
      alignment: 0.5,
      duration: MediaQuery.disableAnimationsOf(context)
          ? Duration.zero
          : const Duration(milliseconds: 250),
    );
  });

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final current = widget.current;
    return Semantics(
      button: true,
      selected: current,
      child: InkWell(
        borderRadius: const BorderRadius.vertical(top: Radius.circular(14)),
        onTap: widget.onTap,
        child: Container(
          constraints: const BoxConstraints(minWidth: 72),
          padding: const EdgeInsets.fromLTRB(8, 6, 8, 7),
          decoration: BoxDecoration(
            border: Border(
              bottom: BorderSide(color: current ? c.primary : Colors.transparent, width: 3),
            ),
          ),
          child: Column(
            spacing: 5,
            children: [
              SizedBox.square(
                dimension: 46,
                child: PhotoTile(
                  widget.category.image?.url,
                  radius: 23,
                  padding: 5,
                  selected: current,
                ),
              ),
              Text(
                widget.category.name,
                maxLines: 1,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: current ? FontWeight.w700 : FontWeight.w500,
                  color: current ? c.primary : c.ink2,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
