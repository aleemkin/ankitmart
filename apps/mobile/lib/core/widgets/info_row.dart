import 'package:flutter/material.dart';

import '../theme/app_colors.dart';

/// One fact with its picture: a time, an address, a person.
class InfoRow extends StatelessWidget {
  const InfoRow({super.key, required this.icon, required this.title, this.detail});
  final IconData icon;
  final String title;
  final String? detail;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return MergeSemantics(
      child: Row(
        crossAxisAlignment: detail == null ? CrossAxisAlignment.center : CrossAxisAlignment.start,
        spacing: 11,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(color: c.soft, borderRadius: BorderRadius.circular(11)),
            child: Icon(icon, size: 18, color: c.onSoft),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(fontSize: 14, height: 1.35, fontWeight: FontWeight.w600),
                ),
                if (detail != null)
                  Text(detail!, style: TextStyle(fontSize: 13, height: 1.35, color: c.ink2)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
