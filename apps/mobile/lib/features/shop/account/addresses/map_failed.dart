import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';

/// Over the address map when none of its pictures loaded.
class MapFailed extends StatelessWidget {
  const MapFailed(this.text, {super.key, required this.onRetry});
  final String text;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => ColoredBox(
    color: context.colors.tile,
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        spacing: 12,
        children: [
          Flexible(
            child: Semantics(
              liveRegion: true,
              child: Text(
                text,
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
                style: const TextStyle(fontWeight: FontWeight.w600, height: 1.4),
              ),
            ),
          ),
          OutlinedButton(onPressed: onRetry, child: const Text('Try again')),
        ],
      ),
    ),
  );
}
