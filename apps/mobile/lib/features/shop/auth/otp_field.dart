import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Six boxes for the code. One invisible text field lies over them, so pasting, deleting, the
/// keyboard's suggestion from the SMS and screen readers work as in any text field.
class OtpField extends StatelessWidget {
  const OtpField({
    super.key,
    required this.controller,
    required this.enabled,
    required this.hasError,
    required this.onChanged,
  });

  static const length = 6;
  final TextEditingController controller;
  final bool enabled, hasError;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 58,
    child: Stack(
      children: [
        Positioned.fill(
          child: ExcludeSemantics(
            child: ValueListenableBuilder(
              valueListenable: controller,
              builder: (context, value, _) => Row(
                spacing: 8,
                children: [
                  for (var i = 0; i < length; i++)
                    Expanded(
                      child: _Box(
                        digit: i < value.text.length ? value.text[i] : '',
                        next: enabled && i == value.text.length,
                        hasError: hasError,
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
        Positioned.fill(
          child: Semantics(
            label: '6-digit code',
            child: TextField(
              controller: controller,
              autofocus: true,
              readOnly: !enabled,
              expands: true,
              maxLines: null,
              showCursor: false,
              enableInteractiveSelection: true,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.done,
              autofillHints: const [AutofillHints.oneTimeCode],
              inputFormatters: [
                FilteringTextInputFormatter.digitsOnly,
                LengthLimitingTextInputFormatter(length),
              ],
              style: const TextStyle(color: Colors.transparent),
              decoration: const InputDecoration(
                filled: false,
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
              ),
              onChanged: onChanged,
            ),
          ),
        ),
      ],
    ),
  );
}

class _Box extends StatelessWidget {
  const _Box({required this.digit, required this.next, required this.hasError});
  final String digit;
  final bool next, hasError;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      alignment: Alignment.center,
      padding: const EdgeInsets.all(6),
      decoration: BoxDecoration(
        color: c.card,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          width: next || hasError ? 2 : 1,
          color: hasError
              ? c.danger
              : next
              ? c.primary
              : c.border,
        ),
      ),
      child: FittedBox(
        child: Text(
          digit,
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700, fontFeatures: tabular),
        ),
      ),
    );
  }
}
