import 'dart:async';

import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../../core/theme/app_colors.dart';
import 'tracking_controller.dart';

/// How old the position on the map is, counted while the customer watches, and a warning when
/// new ones have stopped coming.
class TrackingStatus extends StatefulWidget {
  const TrackingStatus(this.controller, {super.key});
  final TrackingController controller;

  @override
  State<TrackingStatus> createState() => _TrackingStatusState();
}

class _TrackingStatusState extends State<TrackingStatus> {
  late final Timer _clock;

  @override
  void initState() {
    super.initState();
    _clock = Timer.periodic(const Duration(seconds: 5), (_) => setState(() {}));
  }

  @override
  void dispose() {
    _clock.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Obx(() {
    final c = context.colors;
    final offline = widget.controller.tracking.problem.value;
    widget.controller.tracking.data.value; // a new position starts counting again
    final age = widget.controller.age;
    final stale = isStale(age);
    return Row(
      spacing: 8,
      children: [
        Icon(
          stale ? Icons.schedule_rounded : Icons.my_location_rounded,
          size: 18,
          color: stale ? c.warning : c.success,
        ),
        Expanded(
          child: Text(
            [
              ageText(age),
              if (offline != null)
                offline.message
              else if (stale)
                'The delivery person may have a weak signal.',
            ].join('. ').replaceAll('..', '.'),
            style: TextStyle(color: stale ? c.warning : c.ink2, fontWeight: FontWeight.w600),
          ),
        ),
      ],
    );
  });
}
