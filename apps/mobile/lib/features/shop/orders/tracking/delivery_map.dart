import 'package:ankitmart_api/ankitmart_api.dart' as api;
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

import '../../../../core/device/links.dart';
import '../../../../core/env.dart';
import '../../../../core/theme/app_colors.dart';

/// The delivery person and the address on an OpenStreetMap map. The camera keeps both in view until
/// the customer moves the map; a button brings them back.
class DeliveryMap extends StatefulWidget {
  const DeliveryMap({
    super.key,
    required this.rider,
    required this.destination,
    this.interactive = true,
  });

  final api.LatLng rider;
  final api.LatLng? destination;

  /// False for a small preview.
  final bool interactive;

  @override
  State<DeliveryMap> createState() => _DeliveryMapState();
}

class _DeliveryMapState extends State<DeliveryMap> {
  final _map = MapController();
  bool _ready = false;
  bool _moved = false;

  static LatLng _point(api.LatLng at) => LatLng(at.lat.toDouble(), at.lng.toDouble());

  CameraFit get _fit => CameraFit.coordinates(
    coordinates: [_point(widget.rider), if (widget.destination case final to?) _point(to)],
    padding: widget.interactive
        ? const EdgeInsets.fromLTRB(56, 72, 56, 72)
        : const EdgeInsets.fromLTRB(40, 44, 40, 28),
    maxZoom: 16,
  );

  @override
  void didUpdateWidget(DeliveryMap old) {
    super.didUpdateWidget(old);
    final changed = old.rider != widget.rider || old.destination != widget.destination;
    if (_ready && changed && !_moved) _map.fitCamera(_fit);
  }

  void _showBoth() {
    setState(() => _moved = false);
    _map.fitCamera(_fit);
  }

  @override
  void dispose() {
    _map.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Stack(
      children: [
        FlutterMap(
          mapController: _map,
          options: MapOptions(
            initialCameraFit: _fit,
            backgroundColor: c.tile,
            maxZoom: 19,
            onMapReady: () => _ready = true,
            onPositionChanged: (_, byHand) {
              if (byHand && !_moved) setState(() => _moved = true);
            },
            interactionOptions: InteractionOptions(
              keyboardOptions: const KeyboardOptions.disabled(),
              flags: widget.interactive
                  ? InteractiveFlag.all & ~InteractiveFlag.rotate
                  : InteractiveFlag.none,
            ),
          ),
          children: [
            TileLayer(
              urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              userAgentPackageName: Env.appId,
              // A piece that didn't load is tried again once the map has moved away and back.
              evictErrorTileStrategy: EvictErrorTileStrategy.notVisibleRespectMargin,
              maxNativeZoom: 19,
            ),
            MarkerLayer(
              markers: [
                if (widget.destination case final to?)
                  Marker(
                    point: _point(to),
                    width: 44,
                    height: 44,
                    alignment: Alignment.topCenter,
                    child: Icon(
                      Icons.location_on_rounded,
                      size: 44,
                      color: c.danger,
                      semanticLabel: 'Your address',
                    ),
                  ),
                Marker(
                  point: _point(widget.rider),
                  width: 44,
                  height: 44,
                  child: _Rider(color: c.primary, onColor: c.onPrimary),
                ),
              ],
            ),
            const _Attribution(),
          ],
        ),
        if (widget.interactive && _moved)
          Positioned(
            right: 12,
            top: 12,
            child: FilledButton.icon(
              onPressed: _showBoth,
              icon: const Icon(Icons.center_focus_strong_rounded, size: 20),
              label: const Text('Show both'),
            ),
          ),
      ],
    );
  }
}

class _Rider extends StatelessWidget {
  const _Rider({required this.color, required this.onColor});
  final Color color, onColor;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: color,
      shape: BoxShape.circle,
      border: Border.all(color: onColor, width: 3),
      boxShadow: kElevationToShadow[3],
    ),
    child: Icon(
      Icons.delivery_dining_rounded,
      color: onColor,
      size: 24,
      semanticLabel: 'Delivery person',
    ),
  );
}

/// OpenStreetMap asks to be named on every map.
class _Attribution extends StatelessWidget {
  const _Attribution();

  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.bottomRight,
    child: GestureDetector(
      onTap: () => openLink(
        Uri.parse('https://www.openstreetmap.org/copyright'),
        failed: "Couldn't open the web page.",
      ),
      child: Container(
        color: context.colors.card.withValues(alpha: 0.85),
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
        child: Text(
          '© OpenStreetMap contributors',
          style: TextStyle(fontSize: 11, color: context.colors.ink2),
        ),
      ),
    ),
  );
}
