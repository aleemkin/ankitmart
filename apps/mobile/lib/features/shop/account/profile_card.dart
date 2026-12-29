import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/state/shop.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/feedback.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../layout/shop_shell.dart';
import 'labeled_field.dart';
import 'rules.dart';

/// Invites a logged-out customer to log in, saying what it's good for.
class LoginInvite extends StatelessWidget {
  const LoginInvite({super.key});

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('Log in with your phone', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 6),
          Text(
            'Place orders, follow your deliveries and save your addresses. '
            'New here? This also creates your account.',
            style: TextStyle(color: context.colors.ink2, height: 1.4),
          ),
          const SizedBox(height: 16),
          const FilledButton(onPressed: Go.login, child: Text('Log in')),
        ],
      ),
    ),
  );
}

/// The customer's name, which they can change, and phone number.
class ProfileCard extends StatefulWidget {
  const ProfileCard({super.key});

  @override
  State<ProfileCard> createState() => _ProfileCardState();
}

class _ProfileCardState extends State<ProfileCard> {
  late final Worker _onOpen;

  @override
  void initState() {
    super.initState();
    // The tab stays alive in the background: if the details failed, opening it tries again.
    _onOpen = ever(ShopShell.tab, (tab) {
      if (tab == ShopTab.account && Shop.to.me.problem.value != null) Shop.to.load();
    });
  }

  @override
  void dispose() {
    _onOpen.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Obx(() {
    final me = Shop.to.me.data.value;
    final problem = Shop.to.me.problem.value;
    final loading = Shop.to.me.loading.value;
    if (me == null && problem != null && !loading) {
      return Notice(
        tone: NoticeTone.error,
        title: "Your details didn't load",
        message: problem.message,
        child: Align(
          alignment: Alignment.centerLeft,
          child: TextButton(onPressed: Shop.to.me.load, child: const Text('Try again')),
        ),
      );
    }
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: me == null
            ? const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 10,
                children: [Skeleton(width: 150, height: 22), Skeleton(width: 120, height: 16)],
              )
            : _Profile(me, key: ValueKey(me.name)),
      ),
    );
  });
}

class _Profile extends StatefulWidget {
  const _Profile(this.me, {super.key});
  final Me me;

  @override
  State<_Profile> createState() => _ProfileState();
}

class _ProfileState extends State<_Profile> {
  late final _name = TextEditingController(text: widget.me.name);
  late bool _editing = widget.me.name.isEmpty;
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_saving) return;
    setState(() => _error = Rules.name(_name.text));
    if (_error != null) return;
    setState(() => _saving = true);
    try {
      final body = UpdateMeBody(name: _name.text.trim());
      final me = await call(() => shopApi.account.mePatch(updateMeBody: body));
      if (shopApi.session.loggedIn.value) Shop.to.me.set(me);
      if (mounted) setState(() => _editing = false);
    } on ApiProblem catch (problem) {
      if (!mounted) return;
      final issue = problem.issue('name');
      if (issue == null) return showProblem(problem);
      setState(() => _error = issue);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  void _cancel() => setState(() {
    _name.text = widget.me.name;
    _error = null;
    _editing = false;
  });

  @override
  Widget build(BuildContext context) {
    final phone = Text(
      formatPhone(widget.me.phone),
      style: TextStyle(color: context.colors.ink2, fontFeatures: tabular),
    );
    if (!_editing) {
      final c = context.colors;
      return Row(
        children: [
          ExcludeSemantics(
            child: CircleAvatar(
              radius: 28,
              backgroundColor: c.primary,
              child: Text(
                widget.me.name.characters.first.toUpperCase(),
                textScaler: TextScaler.noScaling,
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: c.onPrimary),
              ),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 2,
              children: [
                Text(widget.me.name, style: Theme.of(context).textTheme.titleLarge),
                phone,
              ],
            ),
          ),
          IconButton(
            tooltip: 'Edit your name',
            color: context.colors.primary,
            onPressed: () => setState(() => _editing = true),
            icon: const Icon(Icons.edit_outlined),
          ),
        ],
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        LabeledField(
          label: 'Your name',
          controller: _name,
          error: _error,
          maxLength: 60,
          capitalization: TextCapitalization.words,
          keyboardType: TextInputType.name,
          autofillHints: const [AutofillHints.name],
          action: TextInputAction.done,
          onChanged: (_) => setState(() => _error = null),
          onSubmitted: (_) => _save(),
        ),
        Row(
          spacing: 12,
          children: [
            Expanded(
              child: BusyButton(label: 'Save', onPressed: _saving ? null : _save),
            ),
            if (widget.me.name.isNotEmpty)
              TextButton(onPressed: _saving ? null : _cancel, child: const Text('Cancel')),
          ],
        ),
        phone,
      ],
    );
  }
}
