import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/festivals.dart';
import '../../../core/theme/festive_art.dart';
import '../../../core/theme/look_controller.dart';

/// Chooses how the app looks. A tap changes the app at once, so there is nothing to save.
class LookPage extends StatelessWidget {
  const LookPage({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('App theme')),
    body: Obx(() {
      final looks = LookController.to;
      final choice = looks.choice.value;
      return ListView(
        padding: EdgeInsets.fromLTRB(16, 8, 16, 24 + MediaQuery.paddingOf(context).bottom),
        children: [
          _FollowCard(selected: choice == null, onTap: () => looks.choose(null)),
          const SizedBox(height: 24),
          Text('Or always use one', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 12),
          for (var i = 0; i < AppLook.values.length; i += 2)
            Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 14,
                children: [
                  for (final look in AppLook.values.skip(i).take(2))
                    Expanded(
                      child: _LookTile(
                        look: look,
                        selected: choice == look,
                        onTap: () => looks.choose(look),
                      ),
                    ),
                ],
              ),
            ),
        ],
      );
    }),
  );
}

/// The default: the calendar decides. Says what that means today.
class _FollowCard extends StatelessWidget {
  const _FollowCard({required this.selected, required this.onTap});
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final looks = LookController.to;
    final next = looks.next;
    return _Selectable(
      selected: selected,
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 14,
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(color: c.accent, borderRadius: BorderRadius.circular(14)),
              child: Icon(Icons.auto_awesome_rounded, color: c.onAccent, size: 22),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 4,
                children: [
                  Text('Follow the festivals', style: Theme.of(context).textTheme.titleMedium),
                  Text(
                    'The app dresses up for each festival by itself.',
                    style: TextStyle(color: c.ink2, height: 1.4),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    [
                      'Today: ${looks.today.label}',
                      if (next != null) 'Next: ${next.look.label}, ${_date(next)}',
                    ].join('\n'),
                    style: TextStyle(color: c.ink, fontWeight: FontWeight.w600, height: 1.5),
                  ),
                ],
              ),
            ),
            _Check(selected: selected),
          ],
        ),
      ),
    );
  }

  /// Eid's day is only certain once the moon is seen.
  String _date(FestivalDays days) =>
      '${days.look == AppLook.eid ? 'around ' : ''}${formatDate(days.day)}';
}

class _LookTile extends StatelessWidget {
  const _LookTile({required this.look, required this.selected, required this.onTap});
  final AppLook look;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => _Selectable(
    selected: selected,
    onTap: onTap,
    child: Column(
      children: [
        LookPreview(look: look),
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
          child: Row(
            spacing: 6,
            children: [
              Expanded(
                child: Text(look.label, style: const TextStyle(fontWeight: FontWeight.w700)),
              ),
              _Check(selected: selected),
            ],
          ),
        ),
      ],
    ),
  );
}

/// A card that can be chosen, with a thick coloured edge when it is.
class _Selectable extends StatelessWidget {
  const _Selectable({required this.selected, required this.onTap, required this.child});
  final bool selected;
  final VoidCallback onTap;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    const radius = BorderRadius.all(Radius.circular(18));
    return Semantics(
      button: true,
      selected: selected,
      inMutuallyExclusiveGroup: true,
      child: Material(
        color: c.card,
        borderRadius: radius,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: DecoratedBox(
            position: DecorationPosition.foreground,
            decoration: BoxDecoration(
              borderRadius: radius,
              border: Border.all(color: selected ? c.primary : c.border, width: selected ? 2.5 : 1),
            ),
            child: child,
          ),
        ),
      ),
    );
  }
}

class _Check extends StatelessWidget {
  const _Check({required this.selected});
  final bool selected;

  @override
  Widget build(BuildContext context) => Icon(
    selected ? Icons.check_circle_rounded : Icons.circle_outlined,
    color: selected ? context.colors.primary : context.colors.ink3,
    size: 22,
  );
}
