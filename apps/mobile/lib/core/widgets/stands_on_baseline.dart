import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

/// Lets a drawing stand on the line that the text beside it is written on, in a Row with
/// CrossAxisAlignment.baseline. Without this a Row puts whatever isn't text at its top.
class StandsOnBaseline extends SingleChildRenderObjectWidget {
  const StandsOnBaseline({super.key, required super.child});

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderStandsOnBaseline();
}

class _RenderStandsOnBaseline extends RenderProxyBox {
  @override
  double computeDistanceToActualBaseline(TextBaseline baseline) => size.height;

  @override
  double computeDryBaseline(BoxConstraints constraints, TextBaseline baseline) =>
      getDryLayout(constraints).height;
}
