import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/api/api.dart';
import '../../../core/widgets/ask_sheet.dart';
import '../../../core/widgets/feedback.dart';
import '../../../core/widgets/states.dart';

/// Opens a sheet that asks before doing something to an order. It can't be dragged or tapped away,
/// which would close it while the action is being sent.
Future<void> showActionSheet(BuildContext context, Widget sheet) =>
    openSheet<void>(sheet, context: context, closable: false);

/// The frame of those sheets. While an action runs it can't be closed, as if that would stop it.
/// It closes when the action is done; if that fails it stays open and says why.
class ActionSheet extends StatefulWidget {
  const ActionSheet({
    super.key,
    required this.icon,
    required this.title,
    this.message,
    this.danger = false,
    required this.builder,
  });

  final IconData icon;
  final bool danger;

  final String title;
  final String? message;

  /// [run] does the action, once at a time.
  final List<Widget> Function(
    BuildContext context,
    bool busy,
    Future<void> Function(Future<void> Function() action) run,
  )
  builder;

  @override
  State<ActionSheet> createState() => _ActionSheetState();
}

class _ActionSheetState extends State<ActionSheet> {
  bool _busy = false;
  String? _problem;

  /// Closes this sheet and nothing else, even when a dialog or page has opened over it meanwhile.
  void _close(ModalRoute<Object?>? route) {
    if (route == null || !route.isActive) return; // closed already, such as by logging out
    final navigator = Navigator.of(context);
    route.isCurrent ? navigator.pop() : navigator.removeRoute(route);
  }

  Future<void> _run(Future<void> Function() action) async {
    if (_busy) return;
    final route = ModalRoute.of(context);
    setState(() {
      _busy = true;
      _problem = null;
    });
    try {
      await action();
      if (mounted) _close(route);
    } catch (error) {
      if (!mounted) return;
      final problem = ApiProblem.of(error);
      if (problem.code == ErrorCode.INVALID_STATE) {
        // The order isn't what this sheet shows any more. The page behind it loads it again.
        _close(route);
        showProblem(problem);
      } else {
        setState(() {
          _busy = false;
          _problem = problem.message;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_busy,
    child: AskSheet(
      icon: widget.icon,
      title: widget.title,
      message: widget.message,
      danger: widget.danger,
      children: [
        if (_problem != null)
          Semantics(
            liveRegion: true,
            child: Notice(tone: NoticeTone.error, message: _problem),
          ),
        ...widget.builder(context, _busy, _run),
      ],
    ),
  );
}
