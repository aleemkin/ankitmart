import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// A white box of links, one [MenuRow] per line.
class MenuCard extends StatelessWidget {
  const MenuCard({super.key, required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Card(
    clipBehavior: Clip.antiAlias,
    child: Column(
      children: [
        for (final (index, child) in children.indexed) ...[
          if (index > 0) const Divider(indent: 66),
          child,
        ],
      ],
    ),
  );
}

/// One link of the account menu, with what's chosen now under it.
class MenuRow extends StatelessWidget {
  const MenuRow({
    super.key,
    required this.icon,
    required this.label,
    this.detail,
    this.danger = false,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final String? detail;

  /// Something that can't be undone.
  final bool danger;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      button: true,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: danger ? c.dangerSoft : c.soft,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(icon, size: 20, color: danger ? c.danger : c.onSoft),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: danger ? c.danger : c.ink,
                      ),
                    ),
                    if (detail != null)
                      Text(detail!, style: TextStyle(fontSize: 13, color: c.ink2)),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: c.ink3),
            ],
          ),
        ),
      ),
    );
  }
}
