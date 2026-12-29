import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../api/resource.dart';
import 'states.dart';

/// Said above old data when [resource] couldn't be loaded again. It takes no room otherwise, and
/// goes away after the next good refresh.
class StaleNotice extends StatelessWidget {
  const StaleNotice(
    this.resource, {
    super.key,
    this.also = const [],
    this.padding = const EdgeInsets.fromLTRB(16, 12, 16, 0),
  });

  final Resource<Object?> resource;

  /// Loaded together with [resource] and shown beside it.
  final List<Resource<Object?>> also;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) => Obx(() {
    final failed = [resource, ...also].any((one) => one.problem.value != null);
    if (resource.data.value == null || !failed) return const SizedBox.shrink();
    return Padding(
      padding: padding,
      child: const Notice(
        tone: NoticeTone.warning,
        icon: Icons.cloud_off_rounded,
        message: "Couldn't refresh. This may be out of date.",
      ),
    );
  });
}
