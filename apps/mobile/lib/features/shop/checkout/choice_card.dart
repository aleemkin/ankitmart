import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// A numbered part of checkout.
class CheckoutStep extends StatelessWidget {
  const CheckoutStep({super.key, required this.number, required this.title, required this.child});
  final int number;
  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        Semantics(
          header: true,
          child: Row(
            spacing: 10,
            children: [
              ExcludeSemantics(
                child: CircleAvatar(
                  radius: 13,
                  backgroundColor: c.primary,
                  child: Text(
                    '$number',
                    textScaler: TextScaler.noScaling,
                    style: TextStyle(color: c.onPrimary, fontSize: 13, fontWeight: FontWeight.w800),
                  ),
                ),
              ),
              Expanded(child: Text(title, style: Theme.of(context).textTheme.titleMedium)),
            ],
          ),
        ),
        child,
      ],
    );
  }
}

/// A big, tappable radio card.
class ChoiceCard extends StatelessWidget {
  const ChoiceCard({
    super.key,
    required this.selected,
    required this.onSelect,
    required this.icon,
    required this.title,
    required this.detail,
    this.trailing,
  });

  final bool selected;
  final VoidCallback onSelect;
  final IconData icon;
  final String title;
  final Widget detail;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return ChoiceBox(
      selected: selected,
      onSelect: onSelect,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(
              selected ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded,
              color: selected ? c.primary : c.ink3,
              size: 22,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 3,
                children: [
                  Row(
                    spacing: 6,
                    children: [
                      Icon(icon, color: c.primary, size: 18),
                      Expanded(
                        child: Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
                      ),
                    ],
                  ),
                  DefaultTextStyle.merge(
                    style: TextStyle(color: c.ink2, fontSize: 13.5, height: 1.4),
                    child: detail,
                  ),
                ],
              ),
            ),
            ?trailing,
          ],
        ),
      ),
    );
  }
}

/// The frame of something that can be chosen, read out as a radio button.
class ChoiceBox extends StatelessWidget {
  const ChoiceBox({super.key, required this.selected, required this.onSelect, required this.child});
  final bool selected;
  final VoidCallback onSelect;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      inMutuallyExclusiveGroup: true,
      checked: selected,
      child: Material(
        color: selected ? c.soft : c.card,
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: selected ? c.primary : c.border, width: selected ? 2 : 1),
        ),
        child: InkWell(onTap: onSelect, child: child),
      ),
    );
  }
}
