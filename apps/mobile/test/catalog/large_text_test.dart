import 'package:ankitmart/core/theme/festivals.dart';
import 'package:ankitmart/core/theme/look_controller.dart';
import 'package:ankitmart/features/shop/catalog/category_page.dart';
import 'package:ankitmart/features/shop/catalog/product_page.dart';
import 'package:ankitmart/features/shop/catalog/search_page.dart';
import 'package:ankitmart/features/shop/home/categories_page.dart';
import 'package:ankitmart/features/shop/home/home_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';

import '../helpers.dart';
import 'fakes.dart';

void main() {
  const pages = {
    'home': HomePage(),
    'categories': CategoriesPage(),
    'category': CategoryPage(slug: 'staples', name: 'Staples'),
    'search': SearchPage(),
    'product': ProductPage(slug: 'basmati-rice'),
  };
  for (final MapEntry(key: name, value: page) in pages.entries) {
    testWidgets('$name fits a small phone with large text', (tester) async {
      final fakes = await startTest(
        prefs: {
          'location': '{"pincode":"400001","area":"Chhatrapati Shivaji Terminus Area"}',
          'recent_searches': '["a very long search that somebody typed for some reason"]',
        },
      );
      LookController.to.look.value = AppLook.ganesh;
      fakes
        ..banners([])
        ..categories([
          categoryJson('Staples', id: 'c00000000000000000000001'),
          {...categoryJson('Extraordinarily Long Household Necessities'), 'slug': 'long'},
        ])
        ..products(pageJson([]), category: 'long')
        ..products(
          pageJson(['Rice', 'Extra Long Grain Aged Basmati Rice for Biryani and Pulao']),
          category: 'staples',
        )
        ..oneProduct(
          'basmati-rice',
          productJson(
            name: 'Extra Long Grain Aged Basmati Rice for Biryani and Pulao',
            variants: [
              variantJson(price: 10000000, mrp: 12000000, stock: 2),
              variantJson(id: 'none', label: 'Gift box with 24 assorted jars', stock: 0),
            ],
          ),
        );
      await pumpPage(
        tester,
        MediaQuery.withClampedTextScaling(minScaleFactor: 1.3, child: page),
        size: const Size(360, 1400),
      );
      for (var i = 0; i < 6; i++) {
        await tester.pump(const Duration(milliseconds: 150));
      }
      expect(tester.takeException(), isNull);
      if (page is HomePage) {
        final greeting = find.text('Ganpati Bappa Morya');
        expect(tester.renderObject<RenderParagraph>(greeting).didExceedMaxLines, isFalse);
        expect(tester.getRect(greeting).right, lessThanOrEqualTo(360 - 16));
      }
      // Long enough to show that the page isn't just its skeleton.
      expect(find.textContaining('Staples'), findsWidgets);
      await tester.pumpWidget(const SizedBox());
    });
  }
}
