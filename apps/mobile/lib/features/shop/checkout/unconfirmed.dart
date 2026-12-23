import 'package:flutter/material.dart';

import '../../../core/widgets/feedback.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../layout/shop_shell.dart';

const _text =
    "We couldn't confirm your order. It may have gone through, so please check Your orders "
    'before trying again.';

/// For a customer who has left checkout. It stays longer than other messages: it's about money.
void showUnconfirmed() => messengerKey.currentState
  ?..hideCurrentSnackBar()
  ..showSnackBar(
    SnackBar(
      content: const Text(_text),
      duration: const Duration(seconds: 20),
      persist: false,
      action: SnackBarAction(
        label: 'Your orders',
        onPressed: () => Go.shop(tab: ShopTab.orders),
      ),
    ),
  );

/// The same on the checkout page, where it stays until there's a clear answer.
class UnconfirmedNotice extends StatelessWidget {
  const UnconfirmedNotice({super.key});

  @override
  Widget build(BuildContext context) => Notice(
    tone: NoticeTone.warning,
    message: _text,
    child: OutlinedButton(
      onPressed: () => Go.shop(tab: ShopTab.orders),
      child: const Text('Your orders'),
    ),
  );
}
