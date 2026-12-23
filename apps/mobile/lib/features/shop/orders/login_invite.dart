import 'package:flutter/material.dart';

import '../../../core/widgets/states.dart';
import '../../../go.dart';

/// Shown instead of something that belongs to an account while nobody is logged in.
class LoginInvite extends StatelessWidget {
  const LoginInvite({super.key, required this.message});
  final String message;

  @override
  Widget build(BuildContext context) => EmptyState(
    lottie: 'empty-box',
    title: 'Log in to continue',
    message: message,
    action: 'Log in',
    onAction: Go.login,
  );
}
