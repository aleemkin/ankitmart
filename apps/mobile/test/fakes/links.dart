// The plugin's own way to replace the real one in tests.
// ignore: depend_on_referenced_packages
import 'package:url_launcher_platform_interface/link.dart';
// ignore: depend_on_referenced_packages
import 'package:url_launcher_platform_interface/url_launcher_platform_interface.dart';

/// Keeps the links that open in other apps, instead of opening them.
class FakeLinks extends UrlLauncherPlatform {
  FakeLinks() {
    UrlLauncherPlatform.instance = this;
  }

  final opened = <String>[];

  @override
  LinkDelegate? get linkDelegate => null;

  @override
  Future<bool> launchUrl(String url, LaunchOptions options) async {
    opened.add(url);
    return true;
  }
}
