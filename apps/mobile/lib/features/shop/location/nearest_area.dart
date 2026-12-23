import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:geolocator/geolocator.dart';

/// How far, at most, a customer can be from an area's pin to be matched to it.
const _nearMetres = 6000;

/// The nearest pinned area within 6 km, or null.
ServedArea? nearestArea(LatLng here, List<ServedArea> areas) {
  ServedArea? best;
  var bestDistance = double.infinity;
  for (final area in areas) {
    final pin = area.pin;
    if (pin == null) continue;
    final distance = Geolocator.distanceBetween(
      here.lat.toDouble(),
      here.lng.toDouble(),
      pin.lat.toDouble(),
      pin.lng.toDouble(),
    );
    if (distance <= _nearMetres && distance < bestDistance) {
      best = area;
      bestDistance = distance;
    }
  }
  return best;
}
