import 'package:url_launcher/url_launcher.dart';

import '../widgets/feedback.dart';

/// Opens a link in another app, and says so when no app can open it.
Future<bool> openLink(Uri uri, {required String failed}) async {
  var opened = false;
  try {
    opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
  } catch (_) {}
  if (!opened) showMessage(failed);
  return opened;
}

Future<void> callPhone(String phone) => openLink(
  Uri(scheme: 'tel', path: phone),
  failed: "Couldn't open the phone app. Call $phone.",
);

/// Opens the phone's map app with a pin at the address.
Future<void> navigateTo(double lat, double lng, String label) => openLink(
  Uri.parse('geo:$lat,$lng?q=$lat,$lng(${Uri.encodeComponent(label)})'),
  failed: 'No map app is installed on this phone.',
);
