import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

/// Gives a page its own controller, made when the page opens and closed with it. Two product pages
/// on top of each other each have their own, which GetX's shared instances can't do by themselves.
class Scoped<T extends GetxController> extends StatefulWidget {
  const Scoped({super.key, required this.create, required this.builder});

  final T Function() create;
  final Widget Function(BuildContext context, T controller) builder;

  @override
  State<Scoped<T>> createState() => _ScopedState<T>();
}

class _ScopedState<T extends GetxController> extends State<Scoped<T>> {
  late final T _controller = widget.create();

  @override
  void initState() {
    super.initState();
    _controller.onStart();
  }

  @override
  void dispose() {
    _controller.onDelete();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.builder(context, _controller);
}
