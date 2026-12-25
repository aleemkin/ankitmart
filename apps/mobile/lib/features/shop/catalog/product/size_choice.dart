import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../../core/text/format.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../unit_price.dart';

/// The product's sizes to choose from, each with its price and what it costs per unit.
class SizeChoice extends StatelessWidget {
  const SizeChoice({
    super.key,
    required this.variants,
    required this.selected,
    required this.onPick,
  });

  final List<Variant> variants;
  final Variant? selected;
  final ValueChanged<Variant> onPick;

  @override
  Widget build(BuildContext context) {
    final bulk = variants.any((variant) => isBulk(variant.label));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 10,
      children: [
        Text('Choose a size', style: Theme.of(context).textTheme.titleMedium),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            for (final variant in variants)
              _Choice(
                variant: variant,
                unit: unitPrice(variant.label, variant.price, bulk: bulk, always: true),
                selected: variant.id == selected?.id,
                onTap: () => onPick(variant),
              ),
          ],
        ),
      ],
    );
  }
}

class _Choice extends StatelessWidget {
  const _Choice({
    required this.variant,
    required this.unit,
    required this.selected,
    required this.onTap,
  });

  final Variant variant;
  final String? unit;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final soldOut = variant.stock <= 0;
    final saving = variant.mrp - variant.price;
    final note = TextStyle(fontSize: 12, height: 1.35, color: c.ink3, fontFeatures: tabular);
    return Semantics(
      button: true,
      selected: selected,
      child: Material(
        color: selected ? c.soft : c.card,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: selected ? c.primary : c.border, width: selected ? 2 : 1),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minWidth: 96),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 10, 14, 11),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    variant.label,
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 14.5,
                      color: soldOut ? c.ink3 : c.ink,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    soldOut ? 'Out of stock' : formatPaise(variant.price),
                    style: note.copyWith(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: soldOut ? c.ink3 : c.ink2,
                    ),
                  ),
                  if (unit != null) Text(unit!, style: note),
                  if (saving > 0 && !soldOut)
                    Text(
                      'Save ${formatPaise(saving)}',
                      style: note.copyWith(color: c.offer, fontWeight: FontWeight.w700),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
