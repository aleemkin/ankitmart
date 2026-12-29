import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/state/store.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/states.dart';
import 'delivery_tracker.dart';
import 'location_source.dart';

/// Start and stop sharing the position, always at the top of admin mode. With [onlyWhileActive]
/// it takes no room until something is being shared, or stopped by itself.
class SharingPanel extends StatelessWidget {
  const SharingPanel({super.key, this.onlyWhileActive = false});
  final bool onlyWhileActive;

  @override
  Widget build(BuildContext context) => Obx(() {
    final tracker = DeliveryTracker.to;
    final off = tracker.state.value == Sharing.off;
    final note = tracker.note.value;
    if (onlyWhileActive && off && note == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 8,
        children: [
          if (!onlyWhileActive || !off) const _Status(),
          if (note != null) _Note(note),
          if (tracker.state.value == Sharing.on && !onlyWhileActive) const _BatteryHint(),
        ],
      ),
    );
  });
}

class _Status extends StatelessWidget {
  const _Status();

  @override
  Widget build(BuildContext context) => Obx(() {
    final c = context.colors;
    final tracker = DeliveryTracker.to;
    final state = tracker.state.value;
    final trouble = tracker.trouble.value;
    final sent = tracker.lastSent.value;
    final last = sent == null ? '' : ' Last sent ${formatTime(sent)}.';

    final (title, text) = switch ((state, trouble)) {
      (Sharing.off, _) => ('Going out?', 'Lets customers follow their order.'),
      (Sharing.stopping, _) => ('Stopping…', 'One moment.'),
      (_, SharingTrouble.locationOff) => (
        "Your phone's location is off",
        'Turn it on to go on sharing.$last',
      ),
      (_, SharingTrouble.noPosition) => (
        "Can't find where you are",
        'Still trying. This is quicker outdoors.$last',
      ),
      (_, SharingTrouble.noAnswer) => ("Can't reach AnkitMart", 'Still trying.$last'),
      (Sharing.starting, _) => ('Finding where you are…', 'This is quicker outdoors.'),
      _ => ('Sharing your location', last.trim()),
    };
    final (background, foreground) = switch ((state, trouble)) {
      (Sharing.off || Sharing.stopping, _) => (c.card, c.ink),
      (_, SharingTrouble()) => (c.warningSoft, c.warning),
      _ => (c.successSoft, c.success),
    };
    final locationOff = trouble == SharingTrouble.locationOff;

    return Container(
      padding: const EdgeInsets.fromLTRB(14, 10, 10, 10),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: background == c.card ? c.border : background),
      ),
      child: Row(
        spacing: 10,
        children: [
          Icon(
            state == Sharing.off ? Icons.delivery_dining_rounded : Icons.near_me_rounded,
            color: state == Sharing.off ? c.primary : foreground,
          ),
          Expanded(
            child: Semantics(
              liveRegion: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(fontWeight: FontWeight.w700, color: foreground),
                  ),
                  if (text.isNotEmpty)
                    Text(
                      text,
                      style: TextStyle(
                        fontSize: 13,
                        height: 1.35,
                        color: state == Sharing.off ? c.ink2 : foreground,
                      ),
                    ),
                  if (locationOff)
                    TextButton(
                      style: TextButton.styleFrom(
                        padding: EdgeInsets.zero,
                        foregroundColor: foreground,
                      ),
                      onPressed: LocationSource.to.openLocationSettings,
                      child: const Text('Turn on location'),
                    ),
                ],
              ),
            ),
          ),
          if (state == Sharing.off)
            // Beside large text the button's words go on two lines.
            Flexible(
              child: FilledButton(
                style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 14)),
                onPressed: tracker.start,
                child: const Text('Start delivery', textAlign: TextAlign.center),
              ),
            )
          else
            BusyButton(
              label: 'Stop',
              outlined: true,
              onPressed: state == Sharing.stopping ? null : tracker.stop,
            ),
        ],
      ),
    );
  });
}

/// Why sharing didn't start or stopped by itself, until it's closed.
class _Note extends StatelessWidget {
  const _Note(this.note);
  final SharingNote note;

  @override
  Widget build(BuildContext context) => Notice(
    tone: NoticeTone.warning,
    icon: Icons.info_outline_rounded,
    message: note.text,
    child: Wrap(
      spacing: 4,
      children: [
        if (note.fix != null)
          TextButton(
            onPressed: note.fix == SharingFix.app
                ? LocationSource.to.openAppSettings
                : LocationSource.to.openLocationSettings,
            child: const Text('Open settings'),
          ),
        TextButton(
          onPressed: () => DeliveryTracker.to.note.value = null,
          child: const Text('Close'),
        ),
      ],
    ),
  );
}

/// Phones such as Xiaomi and Realme stop apps with the screen off, unless the admin allows this
/// one. Shown until it's closed once.
class _BatteryHint extends StatefulWidget {
  const _BatteryHint();

  @override
  State<_BatteryHint> createState() => _BatteryHintState();
}

class _BatteryHintState extends State<_BatteryHint> {
  static const _key = 'battery_hint_closed';
  final _store = Get.find<Store>();
  late bool _closed = _store.read(_key, (json) => json as bool) ?? false;

  Future<void> _close() async {
    setState(() => _closed = true);
    await _store.write(_key, true);
  }

  @override
  Widget build(BuildContext context) {
    if (_closed) return const SizedBox.shrink();
    return Notice(
      icon: Icons.battery_saver_rounded,
      message:
          'On phones such as Xiaomi or Realme, sharing may stop when the screen is off. In the '
          "app's settings, open Battery and choose No restrictions.",
      child: Wrap(
        spacing: 4,
        children: [
          TextButton(
            onPressed: LocationSource.to.openAppSettings,
            child: const Text('Open settings'),
          ),
          TextButton(onPressed: _close, child: const Text('Got it')),
        ],
      ),
    );
  }
}
