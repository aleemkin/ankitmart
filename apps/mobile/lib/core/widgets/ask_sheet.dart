import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../theme/app_colors.dart';

/// Opens [sheet], usually an [AskSheet], from the bottom of the screen. Without [closable] only its
/// own buttons close it.
Future<T?> openSheet<T>(Widget sheet, {BuildContext? context, bool closable = true}) =>
    showModalBottomSheet<T>(
      context: context ?? Get.context!,
      isScrollControlled: true,
      useSafeArea: true,
      isDismissible: closable,
      enableDrag: closable,
      showDragHandle: false,
      constraints: const BoxConstraints(maxWidth: 560),
      builder: (_) => sheet,
    );

/// How the app asks or tells something important, everywhere: a picture, one question, what it
/// means, and big buttons under each other, in reach of the thumb.
class AskSheet extends StatelessWidget {
  const AskSheet({
    super.key,
    required this.icon,
    required this.title,
    this.message,
    this.danger = false,
    required this.children,
  });

  final IconData icon;
  final String title;
  final String? message;

  /// Something that can't be undone.
  final bool danger;

  /// What to fill in, and the buttons.
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return SafeArea(
      top: false,
      // Outside the scroll view, so that what is typed scrolls to above the keyboard.
      child: Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 24, 20, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              CircleAvatar(
                radius: 29,
                backgroundColor: danger ? c.dangerSoft : c.soft,
                child: Icon(icon, size: 28, color: danger ? c.danger : c.primary),
              ),
              const SizedBox(height: 14),
              Semantics(
                header: true,
                child: Text(
                  title,
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge
                      ?.copyWith(fontWeight: FontWeight.w800, letterSpacing: -0.3),
                ),
              ),
              if (message != null) ...[
                const SizedBox(height: 6),
                Text(
                  message!,
                  textAlign: TextAlign.center,
                  style: TextStyle(color: c.ink2, height: 1.45),
                ),
              ],
              const SizedBox(height: 20),
              for (final (index, child) in children.indexed) ...[
                if (index > 0) const SizedBox(height: 10),
                child,
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// The button of an [AskSheet] that changes nothing.
class KeepButton extends StatelessWidget {
  const KeepButton(this.label, {super.key, this.enabled = true});
  final String label;
  final bool enabled;

  @override
  Widget build(BuildContext context) => OutlinedButton(
    onPressed: enabled ? () => Navigator.of(context).pop() : null,
    child: Text(label),
  );
}
