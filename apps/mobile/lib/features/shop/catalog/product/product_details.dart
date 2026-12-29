import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../../core/state/shop.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../go.dart';
import '../../home/shop_terms.dart';
import '../card_parts.dart';
import '../price_tag.dart';
import '../unit_price.dart';

/// The name, the size and the price.
class ProductSummary extends StatelessWidget {
  const ProductSummary({
    super.key,
    required this.product,
    required this.variant,
    required this.category,
  });

  final Product product;
  final Variant? variant;
  final Category? category;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final variant = this.variant;
    final unit = variant == null ? null : unitPrice(variant.label, variant.price);
    final low = variant == null ? null : lowStockText(variant.stock);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (category case final category?)
          Semantics(
            // Its own place for screen readers, like the name below: not one big button with the
            // whole page's text.
            container: true,
            button: true,
            child: InkWell(
              borderRadius: BorderRadius.circular(8),
              onTap: () => Go.category(category.slug, category.name),
              child: ConstrainedBox(
                constraints: const BoxConstraints(minHeight: 44),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Flexible(
                      child: Text(
                        category.name,
                        style: TextStyle(color: c.primary, fontWeight: FontWeight.w600),
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded, size: 18, color: c.primary),
                  ],
                ),
              ),
            ),
          ),
        Semantics(
          container: true,
          header: true,
          child: Text(
            product.name,
            style: TextStyle(
              fontSize: 23,
              height: 1.25,
              fontWeight: FontWeight.w700,
              letterSpacing: -0.2,
              color: c.ink,
            ),
          ),
        ),
        if (variant != null) ...[
          const SizedBox(height: 4),
          Text([variant.label, ?unit].join('  ·  '), style: TextStyle(fontSize: 14, color: c.ink3)),
          const SizedBox(height: 14),
          PriceTag(price: variant.price, mrp: variant.mrp, large: true),
          const SizedBox(height: 8),
          Text('Inclusive of all taxes', style: TextStyle(fontSize: 12.5, color: c.ink3)),
          if (low != null || variant.stock <= 0) ...[
            const SizedBox(height: 8),
            Text(
              low ?? 'Out of stock',
              style: TextStyle(
                fontWeight: FontWeight.w700,
                color: low == null ? c.danger : c.offer,
              ),
            ),
          ],
        ],
      ],
    );
  }
}

/// What every order gets.
class TrustMarkers extends StatelessWidget {
  const TrustMarkers({super.key});

  @override
  Widget build(BuildContext context) => Obx(() {
    final c = context.colors;
    final settings = Shop.to.settings.data.value;
    final pay = settings == null ? '' : payBy(settings);
    final express = settings?.expressEnabled ?? false;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
      decoration: BoxDecoration(color: c.soft, borderRadius: BorderRadius.circular(18)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 8,
        children: [
          for (final (icon, text) in [
            if (!Shop.to.noSlots)
              (Icons.event_available_outlined, 'Choose a delivery time')
            else if (express)
              (Icons.bolt_outlined, 'Express delivery'),
            (Icons.account_balance_wallet_outlined, pay.isEmpty ? 'Pay your way' : 'Pay by $pay'),
            (Icons.inventory_2_outlined, 'See each step of your order'),
          ])
            Expanded(
              child: Column(
                spacing: 7,
                children: [
                  Icon(icon, size: 22, color: c.onSoft),
                  Text(
                    text,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 11.5,
                      height: 1.3,
                      fontWeight: FontWeight.w600,
                      color: c.onSoft,
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  });
}

/// The shop's description, and the facts in a table. Facts without a value are left out.
class ProductFacts extends StatelessWidget {
  const ProductFacts({
    super.key,
    required this.product,
    required this.variant,
    required this.category,
  });

  final Product product;
  final Variant? variant;
  final Category? category;

  @override
  Widget build(BuildContext context) => Obx(() {
    final c = context.colors;
    final title = Theme.of(context).textTheme.titleMedium;
    final settings = Shop.to.settings.data.value;
    final facts = [
      ('Net quantity', variant?.label),
      ('Sold by', settings?.shopName),
      (
        'Delivery',
        switch ((settings?.expressEnabled, Shop.to.noSlots)) {
          (null, _) => null,
          (true, false) => 'In the time slot you pick at checkout, or by Express',
          (false, false) => 'In the time slot you pick at checkout',
          (true, true) => 'By Express',
          (false, true) => null,
        },
      ),
      ('Payment', settings == null ? null : payBy(settings)),
    ].where((fact) => fact.$2?.isNotEmpty ?? false);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (product.description.trim().isNotEmpty) ...[
          Text('About this product', style: title),
          const SizedBox(height: 8),
          Text(
            product.description.trim(),
            style: TextStyle(fontSize: 14.5, height: 1.5, color: c.ink2),
          ),
          const SizedBox(height: 20),
        ],
        Text('Information', style: title),
        const SizedBox(height: 4),
        for (final (name, value) in facts)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 11),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: c.border)),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  flex: 2,
                  child: Text(name, style: TextStyle(color: c.ink3)),
                ),
                Expanded(
                  flex: 3,
                  child: Text(value!, style: TextStyle(color: c.ink, height: 1.35)),
                ),
              ],
            ),
          ),
      ],
    );
  });
}
