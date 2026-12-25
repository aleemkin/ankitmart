import 'package:flutter/material.dart';

import '../api/api.dart';
import '../theme/app_colors.dart';
import 'ask_sheet.dart';

/// Lets code without a BuildContext, such as controllers, show messages.
final messengerKey = GlobalKey<ScaffoldMessengerState>();

/// A short message at the bottom of the screen. A new one replaces the old one.
void showMessage(String text, {String? action, VoidCallback? onAction}) {
  final messenger = messengerKey.currentState;
  if (messenger == null) return;
  messenger
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        content: Text(text),
        persist: false,
        action: action == null ? null : SnackBarAction(label: action, onPressed: onAction ?? () {}),
      ),
    );
}

void showProblem(Object error) => showMessage(ApiProblem.of(error).message);

/// Asks before doing something. True only when the person chose [confirm].
Future<bool> confirmDialog({
  required IconData icon,
  required String title,
  required String message,
  required String confirm,
  String cancel = 'Go back',
  bool danger = false,
}) async {
  final result = await openSheet<bool>(
    Builder(
      builder: (context) => AskSheet(
        icon: icon,
        title: title,
        message: message,
        danger: danger,
        children: [
          FilledButton(
            style: danger ? FilledButton.styleFrom(backgroundColor: context.colors.danger) : null,
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(confirm),
          ),
          KeepButton(cancel),
        ],
      ),
    ),
  );
  return result ?? false;
}
