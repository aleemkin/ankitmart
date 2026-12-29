import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// In the privacy policy and on the delete page: a blocked customer can't log in to delete anything.
const blockedText =
    "If your account is blocked, contact the shop first. We'll unblock it so that you can delete it.";

/// A paragraph of the longer texts, such as the privacy policy, spaced for reading.
class PolicyText extends StatelessWidget {
  const PolicyText(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) => Text(text, style: const TextStyle(height: 1.55));
}

/// A list with a dot before each point.
class PolicyList extends StatelessWidget {
  const PolicyList(this.points, {super.key});
  final List<String> points;

  @override
  Widget build(BuildContext context) => Column(
    spacing: 6,
    children: [
      for (final point in points)
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.only(top: 9, right: 10),
              child: Container(
                width: 5,
                height: 5,
                decoration: BoxDecoration(color: context.colors.primary, shape: BoxShape.circle),
              ),
            ),
            Expanded(child: PolicyText(point)),
          ],
        ),
    ],
  );
}
