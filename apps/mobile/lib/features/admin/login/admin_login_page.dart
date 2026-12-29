import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/login.dart';
import '../../../core/theme/admin_theme.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/states.dart';

/// The admin's username and password, the same as on the website. The app then shows admin mode
/// instead of the shop.
class AdminLoginPage extends StatefulWidget {
  const AdminLoginPage({super.key, this.ended});

  /// What happened, when the last login ended by itself.
  final String? ended;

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
  Widget build(BuildContext context) => Theme(
    // Already the look of admin mode, although the shop is still behind it.
    data: adminTheme,
    child: Builder(builder: _page),
  );

  Widget _page(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Shop admin')),
    body: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 28, 20, 32),
        child: AutofillGroup(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Log in to admin mode', style: Theme.of(context).textTheme.headlineSmall),
              const SizedBox(height: 6),
              Text(
                "For the shop's own deliveries. Use the same username and password as on the "
                'website.',
                style: TextStyle(color: context.colors.ink2, height: 1.45),
              ),
              if (widget.ended != null) ...[
                const SizedBox(height: 16),
                Notice(tone: NoticeTone.warning, message: widget.ended),
              ],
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
