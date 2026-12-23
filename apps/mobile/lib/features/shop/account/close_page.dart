import 'package:flutter/widgets.dart';

/// Closes the page [context] is in, with [result]. Does nothing when the customer has already left
/// it, so an answer that comes late never closes the page behind it.
void closePage<T>(BuildContext context, [T? result]) {
  if (!context.mounted) return;
  if (ModalRoute.of(context)?.isCurrent ?? false) Navigator.of(context).pop<T>(result);
}
