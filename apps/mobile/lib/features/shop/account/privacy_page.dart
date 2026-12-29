import 'package:flutter/material.dart';

import '../../../core/env.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/shop_bar.dart';
import 'policy_text.dart';

/// What the shop collects and why. The same policy as on the website: change both together.
class PrivacyPage extends StatelessWidget {
  const PrivacyPage({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: ShopBar(title: const Text('Privacy policy')),
    body: ListView(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
      children: [
        Text('Last updated December 2026', style: TextStyle(color: context.colors.ink2)),
        const SizedBox(height: 12),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const PolicyText(
              'AnkitMart is a local grocery shop. This policy explains what we collect when '
              'you use our website or Android app, and what we do with it.',
            ),
            const _Heading('What we collect'),
            const PolicyList([
              'Your mobile number, to log you in with a one-time code.',
              'Your name, and the addresses you save, with the map pin you set, so we can '
                  'deliver.',
              'If you tap Detect my location, your position is used only on your phone to '
                  "find your area. We don't save it.",
              'Your orders, and for UPI payments the transaction reference (UTR) you send.',
              'In the Android app, a notification token, to tell you about your orders.',
              "In the Android app, crash reports: what went wrong and the phone's model, so we can "
                  'fix it.',
            ]),
            const _Heading('How we use it'),
            const PolicyText(
              "Only to take, deliver and support your orders. We don't sell your data, show "
              'ads, or share it with anyone except the services that run the shop: Google '
              "Firebase sends the login code and app notifications, and collects the app's crash "
              'reports. On the website, Google also checks that a person, not a bot, is asking for '
              'the code. Cloudflare carries the traffic between you and us, and OpenStreetMap '
              'provides the map, so it sees which area of the map you open.',
            ),
            const _Heading('Delivery tracking'),
            const PolicyText(
              'While your order is out for delivery, the Android app can show you where the '
              'delivery person is. We keep only their latest position, never a history, and '
              'never track customers.',
            ),
            const _Heading('Deleting your account'),
            PolicyText(
              'You can delete your account in the app or at '
              '${Uri.parse(Env.website).host}/account/delete once '
              'every order is delivered or cancelled, and no payment check or refund is '
              'waiting. We then delete your name, phone number, addresses and login straight '
              "away. Past orders stay for the shop's accounts and tax records, without your "
              'name, phone number, address or any reason you gave for cancelling. The pincode, '
              "any UTR and the shop's own notes about the order stay with it.",
            ),
            const SizedBox(height: 8),
            const PolicyText(blockedText),
            const _Heading('Contact'),
            const PolicyText('For any question about your data, please contact the shop.'),
            const SizedBox(height: 12),
            const CallShopButton(),
          ],
        ),
      ],
    ),
  );
}

class _Heading extends StatelessWidget {
  const _Heading(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 22, bottom: 8),
    child: Semantics(
      header: true,
      child: Text(text, style: Theme.of(context).textTheme.titleLarge),
    ),
  );
}
