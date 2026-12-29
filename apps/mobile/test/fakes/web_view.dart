import 'package:flutter/widgets.dart';
// The plugin's own way to replace the real web view in tests.
// ignore: depend_on_referenced_packages
import 'package:webview_flutter_platform_interface/webview_flutter_platform_interface.dart';

/// A web view that shows nothing: tests decide where it is and what its page answers.
class FakeWebView extends WebViewPlatform {
  FakeWebView() {
    WebViewPlatform.instance = this;
  }

  final loaded = <String>[];
  String url = '';
  bool hasHistory = false;
  int wentBack = 0;

  /// What the page answers to a script. It can also take long, or throw.
  Future<Object> Function(String script) answer = (_) async => false;
  late NavigationRequestCallback onNavigation;

  @override
  PlatformWebViewController createPlatformWebViewController(
    PlatformWebViewControllerCreationParams params,
  ) => _Controller(params, this);

  @override
  PlatformNavigationDelegate createPlatformNavigationDelegate(
    PlatformNavigationDelegateCreationParams params,
  ) => _Navigation(params, this);

  @override
  PlatformWebViewWidget createPlatformWebViewWidget(PlatformWebViewWidgetCreationParams params) =>
      _View(params);

  @override
  PlatformWebViewCookieManager createPlatformCookieManager(
    PlatformWebViewCookieManagerCreationParams params,
  ) => _Cookies(params);
}

class _Controller extends PlatformWebViewController {
  _Controller(super.params, this.view) : super.implementation();
  final FakeWebView view;

  @override
  Future<void> setJavaScriptMode(JavaScriptMode javaScriptMode) async {}
  @override
  Future<void> setPlatformNavigationDelegate(PlatformNavigationDelegate handler) async {}
  @override
  Future<void> clearLocalStorage() async {}
  @override
  Future<void> loadRequest(LoadRequestParams params) async {
    view.loaded.add(view.url = '${params.uri}');
  }

  @override
  Future<String?> currentUrl() async => view.url;
  @override
  Future<bool> canGoBack() async => view.hasHistory;
  @override
  Future<void> goBack() async => view.wentBack++;
  @override
  Future<Object> runJavaScriptReturningResult(String javaScript) => view.answer(javaScript);
}

class _Navigation extends PlatformNavigationDelegate {
  _Navigation(super.params, this.view) : super.implementation();
  final FakeWebView view;

  @override
  Future<void> setOnNavigationRequest(NavigationRequestCallback onNavigationRequest) async =>
      view.onNavigation = onNavigationRequest;
  @override
  Future<void> setOnProgress(ProgressCallback onProgress) async {}
  @override
  Future<void> setOnWebResourceError(WebResourceErrorCallback onWebResourceError) async {}
}

class _View extends PlatformWebViewWidget {
  _View(super.params) : super.implementation();
  @override
  Widget build(BuildContext context) => const Text('website');
}

class _Cookies extends PlatformWebViewCookieManager {
  _Cookies(super.params) : super.implementation();
  @override
  Future<bool> clearCookies() async => true;
}
