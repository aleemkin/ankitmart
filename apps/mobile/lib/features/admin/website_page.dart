import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

import '../../core/device/links.dart';
import '../../core/env.dart';
import '../../core/theme/app_colors.dart';
import '../../core/widgets/states.dart';

/// Whether a page belongs to the shop's own website. Anything else opens in its own app, so the
/// admin never types a password on another site believing it's the shop's.
bool isOurWebsite(Uri uri) => uri.scheme == 'https' && uri.host == Uri.parse(Env.website).host;

/// The admin's first page on the website, or its login: Back leaves the website from here.
bool isWebsiteStart(Uri uri) =>
    isOurWebsite(uri) && const {'/admin', '/admin/', '/admin/login'}.contains(uri.path);

/// Logs out of the website inside the app too, when admin mode ends.
Future<void> forgetWebsite() async {
  if (WebViewPlatform.instance == null) return; // tests have none
  try {
    await WebViewCookieManager().clearCookies();
    await WebViewController().clearLocalStorage();
  } catch (_) {} // logging out of the app goes on
}

/// The website's admin panel, for everything admin mode doesn't have itself. It finds its way with
/// its own menu, so a new page there needs no change here. It also has its own login, which it remembers until the admin logs out of the app.
class WebsitePage extends StatefulWidget {
  const WebsitePage({super.key});

  @override
  State<WebsitePage> createState() => _WebsitePageState();
}

class _WebsitePageState extends State<WebsitePage> {
  late final Uri _start = Uri.parse('${Env.website}/admin');
  late final WebViewController _web;
  int _progress = 0;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _web = WebViewController();
    unawaited(_open());
  }

  Future<void> _open() async {
    await _web.setJavaScriptMode(JavaScriptMode.unrestricted);
    await _web.setNavigationDelegate(
      NavigationDelegate(
        onProgress: (progress) => _show(() => _progress = progress),
        onWebResourceError: (error) {
          if (error.isForMainFrame ?? false) _show(() => _failed = true);
        },
        onNavigationRequest: (request) {
          final uri = Uri.tryParse(request.url);
          if (!request.isMainFrame || (uri != null && isOurWebsite(uri))) {
            return NavigationDecision.navigate;
          }
          if (uri != null) unawaited(openLink(uri, failed: "Couldn't open this link"));
          return NavigationDecision.prevent;
        },
      ),
    );
    if (_web.platform case final AndroidWebViewController android) {
      await android.setOnShowFileSelector(_pickPhotos);
    }
    await _web.loadRequest(_start);
  }

  void _show(VoidCallback change) {
    if (mounted) setState(change);
  }

  /// The website asks for photos, such as a product's.
  static Future<List<String>> _pickPhotos(FileSelectorParams params) async {
    final picker = ImagePicker();
    final photos = params.mode == FileSelectorMode.openMultiple
        ? await picker.pickMultiImage()
        : [?await picker.pickImage(source: ImageSource.gallery)];
    return [for (final photo in photos) File(photo.path).uri.toString()];
  }

  void _retry() {
    setState(() => _failed = false);
    unawaited(_web.loadRequest(_start)); // after a failure there may be no page to load again
  }

  /// Back goes through the website's pages, and closes it on the admin's first page. Otherwise
  /// leaving would take as many taps as pages were opened.
  Future<void> _back() async {
    final url = Uri.tryParse(await _web.currentUrl() ?? '');
    final leave = _failed || url == null || isWebsiteStart(url);
    if (!leave && await _web.canGoBack()) return _web.goBack();
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: false,
    onPopInvokedWithResult: (didPop, _) {
      if (!didPop) unawaited(_back());
    },
    child: AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.dark,
      child: Scaffold(
        // No title bar: the website has its own, and gets the whole screen below the clock.
        backgroundColor: Colors.white,
        // The one thing over the website: a small way out, not in the way while typing.
        floatingActionButton: MediaQuery.viewInsetsOf(context).bottom > 0
            ? null
            : FloatingActionButton.small(
                tooltip: 'Close the website',
                heroTag: null,
                elevation: 2,
                shape: const CircleBorder(),
                backgroundColor: Colors.white,
                foregroundColor: context.colors.ink2,
                onPressed: () => Navigator.of(context).pop(),
                child: const Icon(Icons.close_rounded, size: 20),
              ),
        body: SafeArea(
          child: _failed
              ? ErrorState(
                  message: "Couldn't open the website. Check your internet connection.",
                  onRetry: _retry,
                )
              : Stack(
                  children: [
                    WebViewWidget(controller: _web),
                    if (_progress < 100)
                      LinearProgressIndicator(value: _progress / 100, minHeight: 2),
                  ],
                ),
        ),
      ),
    ),
  );
}
