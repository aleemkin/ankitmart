import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/state/cart.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/feedback.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/shop_bar.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../layout/shop_shell.dart';
import 'forget_customer.dart';
import 'policy_text.dart';

/// Deletes the customer's account. Opens without a login too, to explain what is deleted.
class DeleteAccountPage extends StatelessWidget {
  const DeleteAccountPage({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: ShopBar(title: const Text('Delete your account')),
    body: ListView(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const PolicyText('When you delete your AnkitMart account:'),
                const SizedBox(height: 8),
                const PolicyList([
                  'Your name, phone number, saved addresses and login are deleted straight away.',
                  "Your past orders stay in the shop's records for accounts and tax, without your "
                      'name, phone number, address or any reason you gave for cancelling. The '
                      "pincode, any UTR and the shop's own notes about the order stay with it.",
                  'You can sign up again later with the same number, as a new customer.',
                ]),
                const SizedBox(height: 8),
                const PolicyText(
                  'You can delete your account once every order is delivered or cancelled, and no '
                  'payment check or refund is waiting.',
                ),
                const SizedBox(height: 8),
                const PolicyText(blockedText),
                const SizedBox(height: 8),
                const CallShopButton(),
                TextButton(
                  onPressed: Go.privacy,
                  style: TextButton.styleFrom(padding: EdgeInsets.zero),
                  child: const Text('Read our privacy policy'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Obx(
          () => shopApi.session.loggedIn.value
              ? const _DeleteNow()
              : const FilledButton(
                  onPressed: Go.login,
                  child: Text('Log in to delete your account', textAlign: TextAlign.center),
                ),
        ),
      ],
    ),
  );
}

/// Whether the account can be deleted now. Checked again when the customer returns to the app.
class _DeletionController extends GetxController {
  final status = Resource<AccountDeletionStatus>(() => call(shopApi.account.meDeletionGet));
  late final Worker _onResume;

  /// A try got no answer, so the account may be gone already.
  bool _unsure = false;

  @override
  void onInit() {
    super.onInit();
    load();
    _onResume = ever(AppResume.to.count, (_) => load());
  }

  Future<void> load() async {
    await status.load();
    // Refused as logged out: the account is gone, and its login with it.
    if (_unsure && !shopApi.session.loggedIn.value) await _deleted();
  }

  @override
  void onClose() {
    _onResume.dispose();
    super.onClose();
  }

  Future<void> delete() async {
    if (_unsure) {
      await load();
      if (!shopApi.session.loggedIn.value) return;
      if (status.problem.value case final problem?) return showProblem(problem);
    }
    final sure = await confirmDialog(
      icon: Icons.person_off_rounded,
      title: 'Delete your account for good?',
      message: "This can't be undone.",
      confirm: 'Delete account',
      cancel: 'Keep my account',
      danger: true,
    );
    if (!sure) return;
    try {
      await call(shopApi.account.meDelete);
    } on ApiProblem catch (problem) {
      if (problem.isOffline || problem.status >= 500) {
        _unsure = true;
        return showMessage(
          "We couldn't confirm it. Your account may already be deleted. Tap Delete my account "
          'again to check.',
        );
      }
      showProblem(problem);
      if (problem.code == ErrorCode.ACCOUNT_DELETION_BLOCKED) await status.load();
      return;
    }
    await _deleted();
  }

  Future<void> _deleted() async {
    _unsure = false;
    await shopApi.session.clear();
    forgetCustomer();
    Cart.to.removeOrdered([for (final item in Cart.to.items) item.input]);
    showMessage('Your account was deleted');
    Go.shop();
  }
}

class _DeleteNow extends StatelessWidget {
  const _DeleteNow();

  @override
  Widget build(BuildContext context) => Scoped(
    create: _DeletionController.new,
    builder: (context, controller) => Obx(() {
      final status = controller.status.data.value;
      final problem = controller.status.problem.value;
      final loading = controller.status.loading.value;
      if (status == null) {
        if (problem == null || loading) return const Skeleton(height: 50, radius: 14);
        return Notice(
          tone: NoticeTone.error,
          title: "This didn't load",
          message: problem.message,
          child: TextButton(onPressed: controller.load, child: const Text('Try again')),
        );
      }
      if (!status.allowed) {
        return Notice(
          tone: NoticeTone.warning,
          message: status.reason ?? "Your account can't be deleted right now.",
          child: OutlinedButton(
            onPressed: () => Go.shop(tab: ShopTab.orders),
            child: const Text('See your orders'),
          ),
        );
      }
      return BusyButton(
        danger: true,
        icon: Icons.delete_outline_rounded,
        label: 'Delete my account',
        onPressed: controller.delete,
      );
    }),
  );
}
