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
import '../../core/widgets/feedback.dart';
import '../../core/widgets/states.dart';
import 'tracking/location_source.dart';

/// Whether an address belongs to the shop's own website.
bool isOurWebsite(Uri uri) => uri.scheme == 'https' && uri.host == Uri.parse(Env.website).host;

/// Whether a page belongs to the website's admin panel. Anything else opens in its own app: other
/// sites, so the admin never types a password there believing it's the shop's, and the customers'
/// shop ("View shop"), which would take the admin panel's place.
bool isAdminPanel(Uri uri) =>
    isOurWebsite(uri) && (uri.path == '/admin' || uri.path.startsWith('/admin/'));

/// Whether the page at [origin] may know where the phone is, such as to pin an area. Asks for the
/// app's own permission first, but only for the shop's website.
Future<bool> mayLocate(String origin) async {
  final site = Uri.tryParse(origin);
  if (site == null || !isOurWebsite(site)) return false;
  return await LocationSource.to.access(ask: true) == LocationAccess.ready;
}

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
/// its own menu, so a new page there needs no change here. It also has its own login, which it
/// remembers until the admin logs out of the app.
class WebsitePage extends StatefulWidget {
  const WebsitePage({super.key, this.path = '/admin'});

  /// Where it opens.
  final String path;

  @override
  State<WebsitePage> createState() => _WebsitePageState();
}

class _WebsitePageState extends State<WebsitePage> {
  late final Uri _start = Uri.parse('${Env.website}${widget.path}');
  late final WebViewController _web;
  int _progress = 0;
  bool _failed = false;
  bool _closing = false;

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
          if (!request.isMainFrame || (uri != null && isAdminPanel(uri))) {
            return NavigationDecision.navigate;
          }
          if (uri != null) unawaited(openLink(uri, failed: "Couldn't open this link"));
          return NavigationDecision.prevent;
        },
      ),
    );
    if (_web.platform case final AndroidWebViewController android) {
      await android.setOnShowFileSelector(_pickPhotos);
      await android.setGeolocationPermissionsPromptCallbacks(
        // Not kept, so that a permission taken back later counts.
        onShowPrompt: (request) async =>
            GeolocationPermissionsResponse(allow: await mayLocate(request.origin), retain: false),
      );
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
    await _close();
  }

  /// Whether a form on the website has changes that aren't saved: the page marks itself then
  /// (apps/web, form/unsaved.ts). A page that doesn't answer can't keep the admin here.
  Future<bool> _unsaved() async {
    if (_failed) return false;
    try {
      final answer = await _web
          .runJavaScriptReturningResult('document.documentElement.dataset.unsaved === "true"')
          .timeout(const Duration(seconds: 1));
      return answer == true;
    } catch (_) {
      return false;
    }
  }

  Future<void> _close() async {
    if (_closing) return;
    _closing = true;
    final close =
        !await _unsaved() ||
        await confirmDialog(
          icon: Icons.edit_note_rounded,
          title: 'Close without saving?',
          message: 'Your changes on this page will be lost.',
          confirm: 'Close',
          danger: true,
        );
    _closing = false;
    if (close && mounted) Navigator.of(context).pop();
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
                onPressed: _close,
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
