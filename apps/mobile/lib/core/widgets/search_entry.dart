import 'package:flutter/material.dart';

import '../../go.dart';
import '../theme/app_colors.dart';

/// Looks like a search field; typing happens on the search page.
class SearchEntry extends StatelessWidget {
  const SearchEntry({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      button: true,
      label: 'Search products',
      excludeSemantics: true,
      onTap: Go.search,
      child: Material(
        color: c.card,
        borderRadius: BorderRadius.circular(15),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: Go.search,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14),
            child: Row(
              spacing: 10,
              children: [
                Icon(Icons.search_rounded, color: c.primary),
                Expanded(
                  child: Text(
                    'Search for rice, milk, soap…',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 15, color: c.ink3),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
