import 'package:flutter/material.dart';

import '../../../core/widgets/ask_sheet.dart';
import '../../../core/widgets/common.dart';
import 'action_sheet.dart';

/// Asks before something that can't be undone, with a text to write first where one is needed.
class ConfirmSheet extends StatefulWidget {
  const ConfirmSheet({
    super.key,
    this.icon = Icons.help_rounded,
    required this.title,
    required this.message,
    required this.confirm,
    required this.onConfirm,
    this.keep = 'Go back',
    this.danger = false,
    this.field,
    this.hint,
    this.help,
    this.required = false,
  });

  final IconData icon;
  final String title, message, confirm;

  /// The button that changes nothing.
  final String keep;
  final bool danger;

  /// The label of the text field, or null for none.
  final String? field;
  final String? hint;

  /// Said under the field.
  final String? help;

  /// Whether the text has to be filled in.
  final bool required;

  /// Gets the text, trimmed.
  final Future<void> Function(String text) onConfirm;

  @override
  State<ConfirmSheet> createState() => _ConfirmSheetState();
}

class _ConfirmSheetState extends State<ConfirmSheet> {
  final _text = TextEditingController();

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ActionSheet(
    icon: widget.icon,
    danger: widget.danger,
    title: widget.title,
    message: widget.message,
    builder: (context, busy, run) => [
      if (widget.field != null)
        TextField(
          controller: _text,
          enabled: !busy,
          maxLength: 200,
          minLines: 1,
          maxLines: 3,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(
            labelText: widget.field,
            hintText: widget.hint,
            helperText: widget.help,
            helperMaxLines: 10, // room for the whole sentence with very large text
          ),
        ),
      ValueListenableBuilder(
        valueListenable: _text,
        builder: (_, value, _) => BusyButton(
          label: widget.confirm,
          danger: widget.danger,
          onPressed: widget.required && value.text.trim().isEmpty
              ? null
              : () => run(() => widget.onConfirm(_text.text.trim())),
        ),
      ),
      KeepButton(widget.keep, enabled: !busy),
    ],
  );
}
