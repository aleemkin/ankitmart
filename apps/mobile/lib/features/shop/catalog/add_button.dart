import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

/// STUB: ADD for one size of a product, which turns into − 2 + once it's in the cart.
class AddButton extends StatelessWidget {
  const AddButton({super.key, required this.product, required this.variant, this.large = false});
  final Product product;
  final Variant variant;
  final bool large;

  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}

/// STUB: − 2 + for a size that's in the cart. Going below 1 removes it; [max] is the stock.
class QtyStepper extends StatelessWidget {
  const QtyStepper({
    super.key,
    required this.variantId,
    required this.name,
    this.max,
    this.large = false,
  });
  final String variantId, name;
  final int? max;
  final bool large;

  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}
