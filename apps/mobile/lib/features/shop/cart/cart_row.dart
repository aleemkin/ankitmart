import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/state/cart.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import '../../../go.dart';
import '../catalog/add_button.dart';
import 'cart_quoter.dart';

/// One cart line. [line] is what the API says about it now: its price, stock and any problem.
class CartRow extends StatelessWidget {
  const CartRow({super.key, required this.item, required this.line, required this.pincode});
  final CartItem item;
  final CartLine? line;
  final String pincode;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final line = this.line;
    // With only some in stock, the customer can still order fewer. Any other problem blocks it.
    final short = line?.problem == CartLineProblem.notEnoughStock;
    final tooMany = short && item.qty > line!.stock;
    final blocked = line?.problem != null && !short;
    final problem = tooMany || blocked ? lineProblemText(line!, pincode) : null;
    final label = line == null || line.variantLabel.isEmpty ? item.variantLabel : line.variantLabel;

    void open() => Go.product(item.slug, item.variantId);
    void remove() => Cart.to.remove(item.variantId);

    final Widget action;
    if (blocked) {
      action = _fix('Remove', remove);
    } else if (tooMany) {
      action = _fix('Change to ${line.stock}', () => Cart.to.setQty(item.variantId, line.stock));
    } else {
      action = QtyStepper(
        variantId: item.variantId,
        name: item.name,
        max: line?.stock ?? Cart.maxQty,
      );
    }

    final name = line?.name ?? item.name;
    final price = (line?.price ?? item.price) * item.qty;
    // A screen reader says the price with the product, so it's clear which one it belongs to.
    final spoken = [name, label, problem ?? formatPaise(price)].join(', ');

    return Semantics(
      container: true,
      explicitChildNodes: true,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 12, 4, 12),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ExcludeSemantics(
              child: GestureDetector(
                onTap: open,
                child: Opacity(
                  opacity: blocked ? 0.5 : 1,
                  child: Container(
                    width: 72,
                    height: 72,
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: c.tile,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: NetImage(line?.image ?? item.image),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Semantics(
                          button: true,
                          label: spoken,
                          excludeSemantics: true,
                          onTap: open,
                          child: InkWell(
                            onTap: open,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  name,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontWeight: FontWeight.w700, height: 1.3),
                                ),
                                const SizedBox(height: 2),
                                Text(label, style: Theme.of(context).textTheme.bodySmall),
                              ],
                            ),
                          ),
                        ),
                      ),
                      IconButton(
                        onPressed: remove,
                        tooltip: 'Remove ${item.name}',
                        icon: Icon(Icons.delete_outline_rounded, size: 20, color: c.ink3),
                      ),
                    ],
                  ),
                  if (problem != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Row(
                        spacing: 6,
                        children: [
                          Icon(Icons.warning_amber_rounded, size: 18, color: c.danger),
                          Expanded(
                            child: Text(
                              problem,
                              style: TextStyle(color: c.danger, fontWeight: FontWeight.w700),
                            ),
                          ),
                        ],
                      ),
                    ),
                  const SizedBox(height: 8),
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: Row(
                      spacing: 8,
                      children: [
                        Expanded(
                          child: problem == null
                              ? ExcludeSemantics(
                                  child: _LinePrice(
                                    price: price,
                                    mrp: (line?.mrp ?? item.mrp) * item.qty,
                                  ),
                                )
                              : Text(
                                  tooMany ? 'Not in the bill yet' : '',
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                        ),
                        action,
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _fix(String text, VoidCallback onPressed) => OutlinedButton(
    style: OutlinedButton.styleFrom(minimumSize: const Size(44, 44)),
    onPressed: onPressed,
    child: Text(text),
  );
}

class _LinePrice extends StatelessWidget {
  const _LinePrice({required this.price, required this.mrp});
  final int price, mrp;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 6,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      Text(
        formatPaise(price),
        style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16, fontFeatures: tabular),
      ),
      if (mrp > price)
        Text(
          formatPaise(mrp),
          style: TextStyle(
            color: context.colors.ink3,
            fontSize: 13,
            decoration: TextDecoration.lineThrough,
            fontFeatures: tabular,
          ),
        ),
    ],
  );
}
