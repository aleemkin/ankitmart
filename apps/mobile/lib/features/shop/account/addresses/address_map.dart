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
import 'map_failed.dart';

/// The customer moves the map until the pin in the middle is on their door. Free OpenStreetMap
/// tiles, no API key. "Use my current location" asks the phone where it is.
///
/// The map is locked until its button is tapped, so scrolling the page never moves the pin. A
/// rough position only moves the map: [onRough] says that the pin still has to be placed.
class AddressMap extends StatefulWidget {
  const AddressMap({
    super.key,
    required this.start,
    required this.unlock,
    required this.onPlaced,
    required this.onRough,
  });
  final LatLng start;

  /// The words on the button that unlocks the map.
  final String unlock;
  final ValueChanged<LatLng> onPlaced;
  final VoidCallback onRough;

  /// Where the map's pictures come from. Tests have no internet.
  @visibleForTesting
  static TileProvider Function() tiles = NetworkTileProvider.new;

  @override
  State<AddressMap> createState() => _AddressMapState();
}

enum _Tiles { loading, failed, loaded }

/// What "Use my current location" found.
enum _Found { nothing, door, roughly }

/// Further off than this, in metres, a position can't be somebody's door. As on the website.
const _exact = 100;

class _AddressMapState extends State<AddressMap> {
  final _map = MapController();
  late map.LatLng _pin = _point(widget.start);
  PositionProblem? _problem;
  bool _locating = false;
  bool _unlocked = false;
  _Found _found = _Found.nothing;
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
      final rough = here.accuracy > _exact;
      _pin = map.LatLng(here.lat, here.lng);
      // Locked again, also when it was unlocked before: the next swipe is often meant for the page.
      setState(() {
        _unlocked = false;
        _found = rough ? _Found.roughly : _Found.door;
      });
      _map.move(_pin, rough ? 16 : 18);
      rough ? widget.onRough() : _place(_pin);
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

  /// Zooming on the spot moves the centre by almost nothing, and leaves the pin where it was. While
  /// the map is locked, it's never the customer who moves it.
  void _moved(MapEvent event) {
    if (event is! MapEventWithMove || !_movable) return;
    final center = event.camera.center;
    if (const map.Distance().as(map.LengthUnit.Meter, _pin, center) <= 5) return;
    _pin = center;
    // They have done what these words ask for.
    if (_problem != null || _found == _Found.roughly) {
      setState(() {
        _problem = null;
        _found = _Found.nothing;
      });
    }
    _place(center);
  }

  void _place(map.LatLng at) =>
      widget.onPlaced(LatLng(lat: _round(at.latitude), lng: _round(at.longitude)));

  /// What to do with the map now, or null when it didn't load: that is said on the map.
  String? get _hint => switch (_tiles) {
    _Tiles.failed => null,
    _ when _unlocked => 'Move the map until the pin is on your door.',
    _ => 'Tap the button on the map, then move the map until the pin is on your door.',
  };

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
                        // It would take the focus from the field that is being filled in.
                        keyboardOptions: const KeyboardOptions.disabled(),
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
                        // A piece that didn't load is tried again once the map has moved away and back.
                        evictErrorTileStrategy: EvictErrorTileStrategy.notVisibleRespectMargin,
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
                    child: MapFailed(switch (_found) {
                      _Found.nothing =>
                        "The map didn't load. Check your internet, or use your current location.",
                      _Found.door =>
                        "The map didn't load, but the pin is set to your current location.",
                      _Found.roughly => "The map didn't load. Check your internet, then try again.",
                    }, onRetry: _tryAgain),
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
                        label: Text(switch (_tiles) {
                          _Tiles.loaded when _found == _Found.nothing => widget.unlock,
                          _Tiles.loaded => 'Move the pin',
                          _ => 'Loading the map…',
                        }),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
        if (_found == _Found.roughly)
          PositionProblemText(
            PositionProblem(['We can only see roughly where you are.', ?_hint].join(' ')),
          )
        else if (_hint case final hint?)
          Text(hint, style: TextStyle(height: 1.4, color: c.ink2)),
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
