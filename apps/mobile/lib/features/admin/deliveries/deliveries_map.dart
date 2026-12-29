import 'package:ankitmart_api/ankitmart_api.dart' hide LatLng;
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:get/get.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/device/links.dart';
import '../../../core/env.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import 'deliveries_controller.dart';
import 'delivery_card.dart';
import 'map_pins.dart';
import 'order_text.dart';

/// Today's deliveries on an OpenStreetMap map, numbered as in the list. Tapping a pin shows its
/// card.
class DeliveriesMap extends StatefulWidget {
  const DeliveriesMap({super.key, required this.controller, this.tiles});
  final DeliveriesController controller;

  /// Tests put in their own, so that they don't load tiles.
  final TileProvider? tiles;

  @override
  State<DeliveriesMap> createState() => _DeliveriesMapState();
}

class _DeliveriesMapState extends State<DeliveriesMap> {
  final _map = MapController();

  /// Orders whose pins are at the tapped place: neighbours can share one.
  Set<String> _selected = const {};

  @override
  void dispose() {
    _map.dispose();
    super.dispose();
  }

  void _select(AdminOrder tapped) {
    final at = pinOf(tapped);
    setState(() {
      _selected = {
        for (final order in widget.controller.orders)
          if (order.id == tapped.id || (metresTo(order, at) ?? double.infinity) < 15) order.id,
      };
    });
  }

  static CameraFit _around(List<LatLng> points) => CameraFit.coordinates(
    coordinates: points,
    padding: const EdgeInsets.fromLTRB(40, 72, 80, 48),
    maxZoom: 16,
  );

  @override
  Widget build(BuildContext context) => Obx(() {
    final c = context.colors;
    final here = widget.controller.here.value;
    final orders = widget.controller.orders;
    final selected = orders.where((order) => _selected.contains(order.id)).toList();
    final pinned = [
      for (final (index, order) in orders.indexed)
        if (pinOf(order) case final at?) (number: index + 1, order: order, at: at),
    ];
    final points = [for (final pin in pinned) pin.at, ?here];
    final missing = orders.length - pinned.length;

    return Column(
      children: [
        Expanded(
          child: Stack(
            children: [
              FlutterMap(
                mapController: _map,
                options: MapOptions(
                  initialCenter: const LatLng(Env.mapLat, Env.mapLng),
                  initialZoom: 12,
                  initialCameraFit: points.isEmpty ? null : _around(points),
                  minZoom: 4,
                  maxZoom: 19,
                  backgroundColor: c.tile,
                  interactionOptions: const InteractionOptions(
                    keyboardOptions: KeyboardOptions.disabled(),
                    flags: InteractiveFlag.all & ~InteractiveFlag.rotate,
                  ),
                  onTap: (_, _) => setState(() => _selected = const {}),
                ),
                children: [
                  TileLayer(
                    urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                    userAgentPackageName: Env.appId,
                    // A piece that didn't load is tried again once the map has moved away and back.
                    evictErrorTileStrategy: EvictErrorTileStrategy.notVisibleRespectMargin,
                    maxNativeZoom: 19,
                    tileProvider: widget.tiles,
                  ),
                  MarkerLayer(
                    markers: [
                      if (here != null)
                        Marker(point: here, width: 30, height: 30, child: const HerePin()),
                      // The first in the list is drawn last, on top of the others.
                      for (final pin in pinned.reversed)
                        Marker(
                          key: ValueKey(pin.order.id),
                          point: pin.at,
                          width: 48,
                          height: 54,
                          alignment: Alignment.topCenter,
                          child: OrderPin(
                            number: pin.number,
                            express: isExpress(pin.order),
                            selected: _selected.contains(pin.order.id),
                            label: '${pin.order.address.name}, ${dueText(pin.order)}',
                            onTap: () => _select(pin.order),
                          ),
                        ),
                    ],
                  ),
                  _Credit(above: selected.isEmpty ? MediaQuery.paddingOf(context).bottom : 0),
                ],
              ),
              Positioned(
                right: 12,
                top: 12,
                child: Column(
                  spacing: 8,
                  children: [
                    if (points.isNotEmpty)
                      _MapButton(
                        icon: Icons.zoom_out_map_rounded,
                        label: 'Show all orders',
                        onPressed: () => _map.fitCamera(_around(points)),
                      ),
                    _MapButton(
                      icon: Icons.my_location_rounded,
                      label: 'Show where I am',
                      onPressed: () =>
                          here == null ? widget.controller.useLocation() : _map.move(here, 16),
                    ),
                  ],
                ),
              ),
              if (orders.isEmpty || missing > 0)
                Positioned(
                  left: 12,
                  top: 12,
                  right: 72,
                  child: Align(
                    alignment: Alignment.topLeft,
                    child: _Label(
                      orders.isEmpty
                          ? 'Nothing left to deliver today'
                          : '${plural(missing, 'order')} without a pin: see the list',
                    ),
                  ),
                ),
            ],
          ),
        ),
        if (selected.isNotEmpty)
          ConstrainedBox(
            constraints: BoxConstraints(
              maxHeight:
                  MediaQuery.sizeOf(context).height * 0.42 + MediaQuery.paddingOf(context).bottom,
            ),
            child: ListView.separated(
              shrinkWrap: true,
              padding: EdgeInsets.fromLTRB(12, 12, 12, 12 + MediaQuery.paddingOf(context).bottom),
              itemCount: selected.length,
              separatorBuilder: (_, _) => const SizedBox(height: 10),
              itemBuilder: (_, index) => DeliveryCard(
                key: ValueKey(selected[index].id),
                order: selected[index],
                number: orders.indexOf(selected[index]) + 1,
                metres: metresTo(selected[index], here),
              ),
            ),
          ),
      ],
    );
  });
}

class _MapButton extends StatelessWidget {
  const _MapButton({required this.icon, required this.label, required this.onPressed});
  final IconData icon;
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => IconButton(
    tooltip: label,
    style: IconButton.styleFrom(
      backgroundColor: context.colors.card,
      foregroundColor: context.colors.ink,
      side: BorderSide(color: context.colors.border),
      minimumSize: const Size.square(48),
    ),
    onPressed: onPressed,
    icon: Icon(icon),
  );
}

class _Label extends StatelessWidget {
  const _Label(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(
      color: context.colors.card,
      borderRadius: BorderRadius.circular(10),
      border: Border.all(color: context.colors.border),
    ),
    child: Text(text, style: const TextStyle(fontSize: 13)),
  );
}

/// OpenStreetMap asks for this on every map.
class _Credit extends StatelessWidget {
  const _Credit({required this.above});

  /// What covers the map's bottom edge.
  final double above;

  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.bottomRight,
    child: Padding(
      padding: EdgeInsets.only(bottom: above),
      child: InkWell(
        onTap: () => openLink(
          Uri.parse('https://www.openstreetmap.org/copyright'),
          failed: "Couldn't open openstreetmap.org",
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
    ),
  );
}
