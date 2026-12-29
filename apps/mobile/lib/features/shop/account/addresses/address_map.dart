import 'dart:async';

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
///
/// The map is locked until its button is tapped, so scrolling the page never moves the pin.
class AddressMap extends StatefulWidget {
  const AddressMap({super.key, required this.start, required this.unlock, required this.onPlaced});
  final LatLng start;

  /// The words on the button that unlocks the map.
  final String unlock;
  final ValueChanged<LatLng> onPlaced;

  /// Where the map's pictures come from. Tests have no internet.
  @visibleForTesting
  static TileProvider Function() tiles = NetworkTileProvider.new;

  @override
  State<AddressMap> createState() => _AddressMapState();
}

enum _Tiles { loading, failed, loaded }

class _AddressMapState extends State<AddressMap> {
  final _map = MapController();
  late map.LatLng _pin = _point(widget.start);
  PositionProblem? _problem;
  bool _locating = false;
  bool _unlocked = false;

  /// The pin was set by the phone's position.
  bool _located = false;
  _Tiles _tiles = _Tiles.loading;
  int _attempt = 0;

  /// Without its pictures nobody can see where they put the pin.
  bool get _movable => _unlocked && _tiles == _Tiles.loaded;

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
      setState(() => _unlocked = _located = true);
      _map.move(_pin, 18);
      _place(_pin);
    } on PositionProblem catch (problem) {
      if (mounted) setState(() => _problem = problem.followedBy('You can also move the map.'));
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  /// One picture is enough: others may fail at the edge of the map. Called while the map is being
  /// built too, so the change waits until that's done.
  void _tilesAre(_Tiles now) {
    if (_tiles == now || _tiles == _Tiles.loaded) return;
    scheduleMicrotask(() {
      if (mounted && _tiles != _Tiles.loaded) setState(() => _tiles = now);
    });
  }

  void _tryAgain() => setState(() {
    _tiles = _Tiles.loading;
    _attempt++;
  });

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
                      interactionOptions: InteractionOptions(
                        // Only ways of zooming that keep the middle, where the pin is.
                        flags: _movable
                            ? InteractiveFlag.drag |
                                  InteractiveFlag.flingAnimation |
                                  InteractiveFlag.pinchZoom |
                                  InteractiveFlag.doubleTapDragZoom
                            : InteractiveFlag.none,
                      ),
                      onMapEvent: _moved,
                    ),
                    children: [
                      TileLayer(
                        key: ValueKey(_attempt),
                        urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                        userAgentPackageName: Env.appId,
                        tileProvider: AddressMap.tiles(),
                        tileBuilder: (_, picture, tile) {
                          if (tile.loadFinishedAt != null) _tilesAre(_Tiles.loaded);
                          return picture;
                        },
                        errorTileCallback: (_, _, _) => _tilesAre(_Tiles.failed),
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
                if (_tiles == _Tiles.failed)
                  Positioned.fill(
                    child: _Failed(located: _located, onRetry: _tryAgain),
                  )
                else if (!_unlocked)
                  Positioned(
                    left: 12,
                    right: 12,
                    bottom: 32,
                    child: Center(
                      child: FilledButton.icon(
                        onPressed: _tiles == _Tiles.loaded
                            ? () => setState(() => _unlocked = true)
                            : null,
                        icon: const Icon(Icons.open_with_rounded, size: 20),
                        label: Text(_tiles == _Tiles.loaded ? widget.unlock : 'Loading the map…'),
                      ),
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

/// Over the map when none of its pictures loaded.
class _Failed extends StatelessWidget {
  const _Failed({required this.located, required this.onRetry});
  final bool located;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => ColoredBox(
    color: context.colors.tile,
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        spacing: 12,
        children: [
          Flexible(
            child: Semantics(
              liveRegion: true,
              child: Text(
                located
                    ? "The map didn't load, but the pin is set to your current location."
                    : "The map didn't load. Check your internet, or use your current location.",
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
                style: const TextStyle(fontWeight: FontWeight.w600, height: 1.4),
              ),
            ),
          ),
          OutlinedButton(onPressed: onRetry, child: const Text('Try again')),
        ],
      ),
    ),
  );
}
