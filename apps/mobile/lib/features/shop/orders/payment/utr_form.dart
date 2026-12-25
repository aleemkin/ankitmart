import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../../core/api/api.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/common.dart';
import '../../../../core/widgets/feedback.dart';
import '../order_controller.dart';

/// Null when it's a UTR number: exactly 12 digits.
String? utrProblem(String utr) =>
    RegExp(r'^\d{12}$').hasMatch(utr) ? null : 'The UTR is the 12-digit number in your UPI app';

/// What to say under the field while typing.
String utrHint(String utr) {
  if (utr.length > 12) return "That's ${utr.length} digits. The UTR number has exactly 12.";
  if (utr.isNotEmpty && utr.length < 12) return '${utr.length} of 12 digits';
  return 'The 12-digit number your UPI app shows after paying';
}

/// The customer sends the UTR number of their UPI payment, for the shop to check.
class UtrForm extends StatefulWidget {
  const UtrForm(this.controller, {super.key});
  final OrderController controller;

  @override
  State<UtrForm> createState() => _UtrFormState();
}

class _UtrFormState extends State<UtrForm> {
  final _utr = TextEditingController();
  String? _problem;

  Future<void> _send() async {
    final utr = _utr.text;
    final wrong = utrProblem(utr);
    if (wrong != null) return setState(() => _problem = wrong);
    FocusScope.of(context).unfocus();
    final spaced = [for (var i = 0; i < 12; i += 4) utr.substring(i, i + 4)].join(' ');
    final sure = await confirmDialog(
      icon: Icons.pin_rounded,
      title: 'Is this UTR number right?',
      message: "$spaced\n\nYou can send it only once, and it can't be changed after that.",
      confirm: 'Yes, send it',
      cancel: 'Check again',
    );
    if (!sure || !mounted) return;
    try {
      await widget.controller.sendUtr(utr);
      showMessage("Thank you! We'll check your payment shortly.");
    } on ApiProblem catch (problem) {
      if (mounted) {
        setState(() => _problem = problem.message);
      } else {
        showProblem(problem);
      }
    }
  }

  @override
  void dispose() {
    _utr.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 12,
    children: [
      TextField(
        controller: _utr,
        keyboardType: TextInputType.number,
        autocorrect: false,
        enableSuggestions: false,
        // Never cut to 12 digits: a longer number is the wrong one, and it can be sent only once.
        inputFormatters: [FilteringTextInputFormatter.digitsOnly],
        onChanged: (_) => setState(() => _problem = null),
        style: const TextStyle(
          fontSize: 18,
          fontWeight: FontWeight.w700,
          letterSpacing: 1.5,
          fontFeatures: tabular,
        ),
        decoration: InputDecoration(
          labelText: 'UTR / UPI reference number',
          helperText: utrHint(_utr.text),
          helperMaxLines: 3,
          errorText: _problem,
        ),
      ),
      BusyButton(label: 'Send UTR number', onPressed: _send),
      Text(
        'You can send it only once, so please check it first.',
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.bodySmall,
      ),
    ],
  );
}
