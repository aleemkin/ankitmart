import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:lottie/lottie.dart';

import '../api/resource.dart';
import '../theme/app_colors.dart';

/// Shows a [Resource]: the skeleton, the error with "Try again", or the data. Pulling down loads it
/// again, so [builder] has to return something scrollable (or set [refresh] to false).
class ResourceView<T> extends StatelessWidget {
  const ResourceView({
    super.key,
    required this.resource,
    required this.builder,
    this.skeleton,
    this.refresh = true,
  });

  final Resource<T> resource;
  final Widget Function(BuildContext context, T data) builder;
  final Widget? skeleton;
  final bool refresh;

  @override
  Widget build(BuildContext context) => Obx(() {
    final data = resource.data.value;
    final problem = resource.problem.value;
    if (data != null) {
      final child = builder(context, data);
      return refresh ? RefreshIndicator(onRefresh: resource.load, child: child) : child;
    }
    if (problem != null && !resource.loading.value) {
      return ErrorState(message: problem.message, onRetry: resource.load);
    }
    return skeleton ?? const Center(child: CircularProgressIndicator());
  });
}

class ErrorState extends StatelessWidget {
  const ErrorState({super.key, required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => EmptyState(
    icon: Icons.cloud_off_rounded,
    title: "This didn't load",
    message: message,
    action: 'Try again',
    onAction: onRetry,
  );
}

/// An empty page: a picture ([lottie], a file name in assets/lottie, or an icon), what's going on,
/// and what to do next.
class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.title,
    this.message,
    this.icon = Icons.inbox_rounded,
    this.lottie,
    this.action,
    this.onAction,
    this.above,
  });

  final String title;
  final String? message;
  final IconData icon;
  final String? lottie;
  final String? action;
  final VoidCallback? onAction;

  /// Over the picture, such as a notice. It scrolls with the rest.
  final Widget? above;

  @override
  Widget build(BuildContext context) => Center(
    child: SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: EdgeInsets.fromLTRB(32, 32, 32, 32 + MediaQuery.paddingOf(context).bottom),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          ?above,
          if (lottie != null)
            Lottie.asset(
              'assets/lottie/$lottie.json',
              height: 170,
              animate: !MediaQuery.disableAnimationsOf(context),
            )
          else
            Icon(icon, size: 56, color: context.colors.ink3),
          const SizedBox(height: 16),
          Text(title, style: Theme.of(context).textTheme.titleLarge, textAlign: TextAlign.center),
          if (message != null) ...[
            const SizedBox(height: 6),
            Text(
              message!,
              textAlign: TextAlign.center,
              style: TextStyle(color: context.colors.ink2, height: 1.4),
            ),
          ],
          if (action != null) ...[
            const SizedBox(height: 20),
            FilledButton(onPressed: onAction, child: Text(action!)),
          ],
        ],
      ),
    ),
  );
}

enum NoticeTone { info, success, warning, error }

/// A coloured box that says something important inside a page.
class Notice extends StatelessWidget {
  const Notice({
    super.key,
    this.title,
    this.message,
    this.tone = NoticeTone.info,
    this.icon,
    this.child,
  });

  final String? title;
  final String? message;
  final NoticeTone tone;
  final IconData? icon;

  /// Under the text, such as a button.
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (background, foreground, defaultIcon) = switch (tone) {
      NoticeTone.info => (c.soft, c.onSoft, Icons.info_outline_rounded),
      NoticeTone.success => (c.successSoft, c.success, Icons.check_circle_outline_rounded),
      NoticeTone.warning => (c.warningSoft, c.warning, Icons.schedule_rounded),
      NoticeTone.error => (c.dangerSoft, c.danger, Icons.error_outline_rounded),
    };
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(16)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon ?? defaultIcon, color: foreground, size: 21),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 4,
              children: [
                if (title != null)
                  Text(
                    title!,
                    style: TextStyle(fontWeight: FontWeight.w700, color: foreground),
                  ),
                if (message != null)
                  Text(message!, style: TextStyle(color: foreground, height: 1.4)),
                ?child,
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// A grey block that pulses gently while the real thing loads.
class Skeleton extends StatefulWidget {
  const Skeleton({super.key, this.width, this.height, this.radius = 10});
  final double? width, height;
  final double radius;

  @override
  State<Skeleton> createState() => _SkeletonState();
}

class _SkeletonState extends State<Skeleton> with SingleTickerProviderStateMixin {
  late final _pulse = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
    lowerBound: 0.45,
    value: 1,
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _pulse.stop();
    } else {
      _pulse.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(
    opacity: _pulse,
    child: Container(
      width: widget.width,
      height: widget.height,
      decoration: BoxDecoration(
        color: context.colors.border,
        borderRadius: BorderRadius.circular(widget.radius),
      ),
    ),
  );
}
