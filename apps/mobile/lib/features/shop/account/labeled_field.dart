import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../core/theme/app_colors.dart';
import 'rules.dart';

/// A text field with its name above it, where a long name can wrap, and its error below.
class LabeledField extends StatelessWidget {
  const LabeledField({
    super.key,
    required this.label,
    required this.controller,
    this.error,
    this.hint,
    this.optional = false,
    this.maxLength,
    this.keyboardType,
    this.capitalization = TextCapitalization.none,
    this.autofillHints,
    this.formatters = const [],
    this.prefix,
    this.autofocus = false,
    this.readOnly = false,
    this.action = TextInputAction.next,
    this.onChanged,
    this.onSubmitted,
  });

  final String label;
  final TextEditingController controller;
  final String? error, hint;
  final bool optional, autofocus, readOnly;
  final int? maxLength;
  final TextInputType? keyboardType;
  final TextCapitalization capitalization;
  final Iterable<String>? autofillHints;
  final List<TextInputFormatter> formatters;
  final Widget? prefix;
  final TextInputAction action;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 6,
    children: [
      ExcludeSemantics(
        child: Text.rich(
          TextSpan(
            text: label,
            style: const TextStyle(fontWeight: FontWeight.w700),
            children: [
              if (optional)
                TextSpan(
                  text: ' (optional)',
                  style: TextStyle(fontWeight: FontWeight.w400, color: context.colors.ink3),
                ),
            ],
          ),
        ),
      ),
      Semantics(
        label: optional ? '$label (optional)' : label,
        child: TextField(
          controller: controller,
          autofocus: autofocus,
          readOnly: readOnly,
          keyboardType: keyboardType,
          textCapitalization: capitalization,
          autofillHints: autofillHints,
          textInputAction: action,
          inputFormatters: [
            ...formatters,
            if (maxLength != null) LengthLimitingTextInputFormatter(maxLength),
          ],
          onChanged: onChanged,
          onSubmitted: onSubmitted,
          decoration: InputDecoration(hintText: hint, errorText: error, prefixIcon: prefix),
        ),
      ),
    ],
  );
}

/// An Indian mobile number: a fixed "+91" and 10 digits. [controller] holds only the digits.
class PhoneField extends StatelessWidget {
  const PhoneField({
    super.key,
    required this.label,
    required this.controller,
    this.error,
    this.autofocus = false,
    this.readOnly = false,
    this.action = TextInputAction.next,
    this.onChanged,
    this.onSubmitted,
  });

  final String label;
  final TextEditingController controller;
  final String? error;
  final bool autofocus, readOnly;
  final TextInputAction action;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;

  @override
  Widget build(BuildContext context) => LabeledField(
    label: label,
    controller: controller,
    error: error,
    hint: '98765 43210',
    autofocus: autofocus,
    readOnly: readOnly,
    action: action,
    keyboardType: TextInputType.phone,
    autofillHints: const [AutofillHints.telephoneNumberNational],
    formatters: [_MobileFormatter()],
    prefix: Padding(
      padding: const EdgeInsets.only(left: 16, right: 10),
      child: Center(
        widthFactor: 1,
        child: Text(
          '+91',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: context.colors.ink2),
        ),
      ),
    ),
    onChanged: onChanged,
    onSubmitted: onSubmitted,
  );
}

class _MobileFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    final digits = mobileDigits(newValue.text);
    if (digits == newValue.text) return newValue;
    return TextEditingValue(
      text: digits,
      selection: TextSelection.collapsed(offset: digits.length),
    );
  }
}
