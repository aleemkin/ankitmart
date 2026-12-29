import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/session.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/shop_bar.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../account/close_page.dart';
import '../account/labeled_field.dart';
import 'login_controller.dart';
import 'otp_field.dart';
import 'phone_auth.dart';

/// Logs the customer in with their phone number, and closes with true once they are.
class LoginPage extends StatelessWidget {
  const LoginPage({super.key, this.auth = const PhoneAuth()});
  final PhoneAuth auth;

  @override
  Widget build(BuildContext context) => Scoped(
    create: () => LoginController(auth, onDone: () => closePage(context, true)),
    builder: (_, controller) => Obx(() {
      final step = controller.step.value;
      return PopScope(
        // They're already logged in when asked for their name, so leaving there still counts.
        canPop: step != LoginStep.name,
        onPopInvokedWithResult: (didPop, _) {
          if (!didPop) closePage(context, true);
        },
        child: Scaffold(
          appBar: ShopBar(
            below: Align(
              alignment: const Alignment(0, -0.6),
              child: BrandMark(color: context.colors.onHeader, size: 28, cart: 62, moving: true),
            ),
            belowHeight: 84,
          ),
          body: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 6, 20, 32),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Semantics(
                    header: true,
                    child: Text(
                      step == LoginStep.name ? "What's your name?" : 'Log in with your phone',
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(switch (step) {
                    LoginStep.phone =>
                      "We'll send a 6-digit code to your phone. New here? "
                          'This also creates your account.',
                    LoginStep.code =>
                      'Enter the code we sent to ${formatPhone('+91${controller.phone.text}')}.',
                    LoginStep.name => "So we know who we're delivering to.",
                  }, style: TextStyle(color: context.colors.ink2, height: 1.4)),
                  const SizedBox(height: 24),
                  switch (step) {
                    LoginStep.phone => _PhoneStep(controller),
                    LoginStep.code => _CodeStep(controller),
                    LoginStep.name => _NameStep(controller),
                  },
                ],
              ),
            ),
          ),
        ),
      );
    }),
  );
}

class _PhoneStep extends StatelessWidget {
  const _PhoneStep(this.controller);
  final LoginController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final error = controller.error.value;
    final busy = controller.busy.value;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 16,
      children: [
        if (shopApi.session.endedByItself.value) const Notice(message: Session.endedText),
        if (!controller.ready)
          const Notice(
            tone: NoticeTone.warning,
            icon: Icons.info_outline_rounded,
            message:
                "Phone login isn't working right now. Close the app and open it again, "
                'or call the shop.',
            child: Padding(padding: EdgeInsets.only(top: 6), child: CallShopButton()),
          ),
        PhoneField(
          label: 'Mobile number',
          controller: controller.phone,
          error: error,
          autofocus: true,
          readOnly: busy, // the code goes to the number as it was when they tapped
          action: TextInputAction.done,
          onChanged: (_) => controller.clearError(),
          onSubmitted: (_) => controller.send(),
        ),
        if (controller.blocked.value) const CallShopButton(),
        BusyButton(
          label: busy ? 'Sending code…' : 'Send code',
          onPressed: controller.ready && !busy ? controller.send : null,
        ),
        Center(
          child: Wrap(
            alignment: WrapAlignment.center,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text('By continuing, you agree to our', style: Theme.of(context).textTheme.bodySmall),
              TextButton(
                onPressed: Go.privacy,
                style: TextButton.styleFrom(
                  minimumSize: const Size(44, 44),
                  padding: const EdgeInsets.symmetric(horizontal: 4),
                  textStyle: Theme.of(context).textTheme.bodySmall
                      ?.copyWith(fontWeight: FontWeight.w700),
                ),
                child: const Text('privacy policy'),
              ),
            ],
          ),
        ),
      ],
    );
  });
}

class _CodeStep extends StatelessWidget {
  const _CodeStep(this.controller);
  final LoginController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final error = controller.error.value;
    final busy = controller.busy.value;
    final wait = controller.resendIn.value;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        OtpField(
          controller: controller.code,
          enabled: !busy,
          hasError: error != null,
          onChanged: (code) {
            controller.clearError();
            if (code.length == OtpField.length) controller.verify();
          },
        ),
        if (error != null)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Semantics(
              liveRegion: true,
              child: Text(
                error,
                style: TextStyle(color: context.colors.danger, fontWeight: FontWeight.w600),
              ),
            ),
          ),
        if (controller.blocked.value)
          const Padding(padding: EdgeInsets.only(top: 12), child: CallShopButton()),
        const SizedBox(height: 20),
        ValueListenableBuilder(
          valueListenable: controller.code,
          builder: (context, code, _) => BusyButton(
            label: busy ? 'Checking…' : 'Log in',
            onPressed: busy || code.text.length != OtpField.length ? null : controller.verify,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          children: [
            TextButton(
              onPressed: busy ? null : controller.changeNumber,
              child: const Text('Change number'),
            ),
            TextButton(
              onPressed: busy || wait > 0 ? null : controller.send,
              child: Text(wait > 0 ? 'Resend code in ${wait}s' : 'Resend code'),
            ),
          ],
        ),
      ],
    );
  });
}

class _NameStep extends StatelessWidget {
  const _NameStep(this.controller);
  final LoginController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final busy = controller.busy.value;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 20,
      children: [
        LabeledField(
          label: 'Your name',
          controller: controller.name,
          error: controller.error.value,
          maxLength: 60,
          autofocus: true,
          capitalization: TextCapitalization.words,
          keyboardType: TextInputType.name,
          autofillHints: const [AutofillHints.name],
          action: TextInputAction.done,
          onChanged: (_) => controller.clearError(),
          onSubmitted: (_) => controller.saveName(),
        ),
        BusyButton(
          label: busy ? 'Saving…' : 'Continue',
          onPressed: busy ? null : controller.saveName,
        ),
      ],
    );
  });
}
