import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/api.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/feedback.dart';
import '../../../core/widgets/states.dart';

/// Opens a sheet from the bottom that asks before doing something to an order.
Future<void> showActionSheet(BuildContext context, Widget sheet) => showModalBottomSheet<void>(
  context: context,
  isScrollControlled: true,
  useSafeArea: true,
  enableDrag: false, // dragging would close it while the action is being sent
  showDragHandle: false,
  builder: (_) => sheet,
);

/// The frame of those sheets. While an action runs it can't be closed, as if that would stop it.
/// It closes when the action is done; if that fails it stays open and says why.
class ActionSheet extends StatefulWidget {
  const ActionSheet({super.key, required this.title, this.message, required this.builder});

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
    child: SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(20, 12, 20, 20 + MediaQuery.viewInsetsOf(context).bottom),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 12,
        children: [
          Row(
            children: [
              Expanded(child: Text(widget.title, style: Theme.of(context).textTheme.titleLarge)),
              IconButton(
                tooltip: 'Close',
                onPressed: _busy ? null : () => Navigator.of(context).pop(),
                icon: const Icon(Icons.close_rounded),
              ),
            ],
          ),
          if (widget.message != null)
            Text(widget.message!, style: TextStyle(color: context.colors.ink2, height: 1.45)),
          if (_problem != null)
            Semantics(
              liveRegion: true,
              child: Notice(tone: NoticeTone.error, message: _problem),
            ),
          ...widget.builder(context, _busy, _run),
        ],
      ),
    ),
  );
}
