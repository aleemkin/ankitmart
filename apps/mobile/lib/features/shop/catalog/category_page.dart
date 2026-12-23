import 'package:flutter/material.dart';

/// STUB
class CategoryPage extends StatelessWidget {
  const CategoryPage({super.key, required this.slug, required this.name});
  final String slug;
  final String name;

  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('CategoryPage')));
}
