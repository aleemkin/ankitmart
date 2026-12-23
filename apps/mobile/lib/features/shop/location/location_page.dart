import 'package:flutter/material.dart';

/// STUB
class LocationPage extends StatelessWidget {
  const LocationPage({super.key, this.reason, this.welcome = false});
  final String? reason;
  final bool welcome;

  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('LocationPage')));
}
