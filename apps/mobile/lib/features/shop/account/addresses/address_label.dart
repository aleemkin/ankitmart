import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../labeled_field.dart';

/// The picture of an address with this [label], the same everywhere.
IconData addressIcon(String label) => switch (label.trim().toLowerCase()) {
  'home' => Icons.home_rounded,
  'work' => Icons.work_rounded,
  _ => Icons.location_on_rounded,
};

/// "Save as" on the address form: Home, Work, or a name the customer types.
class AddressLabelField extends StatefulWidget {
  const AddressLabelField({
    super.key,
    required this.controller,
    required this.error,
    required this.onChanged,
  });

  final TextEditingController controller;
  final String? error;
  final VoidCallback onChanged;

  @override
  State<AddressLabelField> createState() => _AddressLabelFieldState();
}

class _AddressLabelFieldState extends State<AddressLabelField> {
  static const _options = ['Home', 'Work', 'Other'];

  /// Kept apart from the text, so "Home 2" can be typed without the box closing at "Home".
  late bool _other = !['Home', 'Work'].contains(widget.controller.text);

  void _choose(String option) {
    if (option == 'Other' && _other) return;
    setState(() {
      _other = option == 'Other';
      widget.controller.text = _other ? '' : option;
    });
    widget.onChanged();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        const Text('Save as', style: TextStyle(fontWeight: FontWeight.w700)),
        Wrap(
          spacing: 8,
          children: [
            for (final option in _options)
              ChoiceChip(
                label: Text(option),
                selected: option == 'Other' ? _other : !_other && widget.controller.text == option,
                onSelected: (_) => _choose(option),
                showCheckmark: false,
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                labelStyle: TextStyle(fontWeight: FontWeight.w700, color: c.ink),
                backgroundColor: c.card,
                selectedColor: c.soft,
                shape: const StadiumBorder(),
                side: WidgetStateBorderSide.resolveWith(
                  (states) => states.contains(WidgetState.selected)
                      ? BorderSide(color: c.primary, width: 2)
                      : BorderSide(color: c.border),
                ),
              ),
          ],
        ),
        if (_other)
          LabeledField(
            label: 'Name for this address',
            controller: widget.controller,
            error: widget.error,
            maxLength: 30,
            capitalization: TextCapitalization.words,
            action: TextInputAction.done,
            onChanged: (_) => widget.onChanged(),
          ),
      ],
    );
  }
}
