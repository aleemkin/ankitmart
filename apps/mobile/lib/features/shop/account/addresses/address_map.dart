import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart' as map;

import '../../../../core/device/links.dart';
import '../../../../core/env.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/common.dart';
import '../../location/phone_position.dart';

/// The customer moves the map until the pin in the middle is on their door. Free OpenStreetMap
/// tiles, no API key. "Use my current location" asks the phone where it is.
class AddressMap extends StatefulWidget {
  const AddressMap({super.key, required this.start, required this.onPlaced});
  final LatLng start;
  final ValueChanged<LatLng> onPlaced;

  @override
  State<AddressMap> createState() => _AddressMapState();
}

class _AddressMapState extends State<AddressMap> {
  final _map = MapController();
  late map.LatLng _pin = _point(widget.start);
  PositionProblem? _problem;
  bool _locating = false;

  static map.LatLng _point(LatLng at) => map.LatLng(at.lat.toDouble(), at.lng.toDouble());

  @override
  void dispose() {
    _map.dispose();
    super.dispose();
  }

  Future<void> _locate() async {
    setState(() {
      _locating = true;
      _problem = null;
    });
    try {
      final here = await phonePosition(precise: true);
      if (!mounted) return;
      _pin = _point(here);
      _map.move(_pin, 18);
      _place(_pin);
    } on PositionProblem catch (problem) {
      if (mounted) setState(() => _problem = problem.followedBy('You can also move the map.'));
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  /// Zooming on the spot moves the centre by almost nothing, and leaves the pin where it was.
  void _moved(MapEvent event) {
    if (event is! MapEventWithMove) return;
    final center = event.camera.center;
    if (const map.Distance().as(map.LengthUnit.Meter, _pin, center) <= 5) return;
    _pin = center;
    _place(center);
  }

  void _place(map.LatLng at) =>
      widget.onPlaced(LatLng(lat: _round(at.latitude), lng: _round(at.longitude)));

  /// More digits than this say nothing about a door.
  static double _round(double degrees) => (degrees * 1e6).round() / 1e6;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        Container(
          height: 260,
          foregroundDecoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: c.border),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: Stack(
              alignment: Alignment.center,
              children: [
                Semantics(
                  label: 'Map with your door in the middle',
                  child: FlutterMap(
                    mapController: _map,
                    options: MapOptions(
                      initialCenter: _pin,
                      initialZoom: 17,
                      maxZoom: 19,
                      backgroundColor: c.tile,
                      interactionOptions: const InteractionOptions(
                        flags: InteractiveFlag.all & ~InteractiveFlag.rotate,
                      ),
                      onMapEvent: _moved,
                    ),
                    children: [
                      TileLayer(
                        urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                        userAgentPackageName: Env.appId,
                      ),
                      SimpleAttributionLayer.singleLink(
                        text: '© OpenStreetMap',
                        backgroundColor: c.card,
                        foregroundColor: c.ink2,
                        onTap: () => openLink(
                          Uri.parse('https://www.openstreetmap.org/copyright'),
                          failed: "Couldn't open openstreetmap.org.",
                        ),
                      ),
                    ],
                  ),
                ),
                IgnorePointer(
                  // The tip of the pin, not the middle of the picture, is on the map's centre.
                  child: Transform.translate(
                    offset: const Offset(0, -20),
                    child: Icon(Icons.location_on, size: 48, color: c.primary),
                  ),
                ),
              ],
            ),
          ),
        ),
        BusyButton(
          outlined: true,
          icon: Icons.my_location_rounded,
          label: _locating ? 'Finding you…' : 'Use my current location',
          onPressed: _locate,
        ),
        if (_problem case final problem?) PositionProblemText(problem),
      ],
    );
  }
}
