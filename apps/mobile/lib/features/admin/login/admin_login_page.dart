import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import '../../../core/api.dart';
import '../../../core/login.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/states.dart';

/// The admin's username and password, the same as on the website. The app then shows admin mode
/// instead of the shop.
class AdminLoginPage extends StatefulWidget {
  const AdminLoginPage({super.key});

  @override
  State<AdminLoginPage> createState() => _AdminLoginPageState();
}

class _AdminLoginPageState extends State<AdminLoginPage> {
  final _username = TextEditingController();
  final _password = TextEditingController();
  bool _hidden = true;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _username.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy) return;
    final username = _username.text.trim();
    final password = _password.text;
    if (username.isEmpty || password.isEmpty) {
      setState(() => _error = 'Enter your username and password');
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final session = await call(
        () => adminApi.adminAuth.adminAuthLoginPost(
          adminLoginBody: AdminLoginBody(
            username: username,
            password: password,
            client: ClientKind.app,
          ),
        ),
      );
      TextInput.finishAutofillContext();
      await signInAdmin(session);
      Get.until((route) => route.isFirst); // app.dart shows admin mode there
    } catch (error) {
      if (mounted) setState(() => _error = ApiProblem.of(error).message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _typed(String _) {
    if (_error != null) setState(() => _error = null);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(),
    body: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 32),
        child: AutofillGroup(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Align(alignment: Alignment.centerLeft, child: BrandMark(size: 24)),
              const SizedBox(height: 28),
              Text('Log in to admin mode', style: Theme.of(context).textTheme.headlineSmall),
              const SizedBox(height: 6),
              Text(
                "For the shop's own deliveries. Use the same username and password as on the "
                'website.',
                style: TextStyle(color: context.colors.ink2, height: 1.45),
              ),
              const SizedBox(height: 24),
              TextField(
                controller: _username,
                enabled: !_busy,
                onChanged: _typed,
                autocorrect: false,
                enableSuggestions: false,
                autofillHints: const [AutofillHints.username],
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(labelText: 'Username'),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _password,
                enabled: !_busy,
                onChanged: _typed,
                onSubmitted: (_) => _submit(),
                obscureText: _hidden,
                autofillHints: const [AutofillHints.password],
                textInputAction: TextInputAction.done,
                decoration: InputDecoration(
                  labelText: 'Password',
                  suffixIcon: IconButton(
                    tooltip: _hidden ? 'Show password' : 'Hide password',
                    onPressed: () => setState(() => _hidden = !_hidden),
                    icon: Icon(_hidden ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                  ),
                ),
              ),
              if (_error != null) ...[
                const SizedBox(height: 14),
                Semantics(
                  liveRegion: true,
                  child: Notice(tone: NoticeTone.error, message: _error),
                ),
              ],
              const SizedBox(height: 22),
              BusyButton(label: _busy ? 'Logging in…' : 'Log in', onPressed: _submit),
            ],
          ),
        ),
      ),
    ),
  );
}
