import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/core/theme/festivals.dart';
import 'package:ankitmart/core/theme/look_controller.dart';
import 'package:ankitmart/features/shop/cart/cart_bar.dart';
import 'package:ankitmart/features/shop/catalog/category/category_page.dart';
import 'package:ankitmart/features/shop/catalog/product/product_page.dart';
import 'package:ankitmart/features/shop/catalog/product_card.dart';
import 'package:ankitmart/features/shop/catalog/search/search_page.dart';
import 'package:ankitmart/features/shop/home/categories_page.dart';
import 'package:ankitmart/features/shop/home/home_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fakes/catalog.dart';
import '../helpers.dart';

void main() {
  // The test's own font is about twice as wide as the app's.
  setUpAll(() async {
    final font = FontLoader('PlusJakartaSans')
      ..addFont(rootBundle.load('assets/fonts/PlusJakartaSans.ttf'));
    await font.load();
  });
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
      // Long enough to show that the page isn't just its skeleton.
      expect(find.textContaining('Staples'), findsWidgets);
      await tester.pumpWidget(const SizedBox());
    });
  }

  for (final (factor, columns) in [(1.0, 3), (1.3, 2), (2.0, 2)]) {
    testWidgets('$columns products in a row with text $factor times as large', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..banners([])
        ..categories([
          for (final name in ['Personal Care', 'Household', 'Beverages', 'Staples'])
            {...categoryJson(name), 'slug': 'staples'},
        ])
        ..products(pageJson(['Rice', 'Atta', 'Poha', 'Besan']), category: 'staples');
      final rice = product(price: 15100);
      Cart.to.add(CartItem.of(rice, rice.variants.first));

      Future<void> show(Widget page) async {
        await pumpPage(
          tester,
          Builder(
            builder: (context) => MediaQuery(
              data: MediaQuery.of(context).copyWith(textScaler: _AndroidText(factor)),
              child: page,
            ),
          ),
          size: const Size(411, 1400),
        );
        for (var i = 0; i < 6; i++) {
          await tester.pump(const Duration(milliseconds: 150));
        }
        expect(tester.takeException(), isNull);
      }

      await show(const CategoryPage(slug: 'staples', name: 'Staples'));
      final cards = find.byType(ProductCard);
      final top = tester.getTopLeft(cards.first).dy;
      final row = [
        for (var i = 0; i < cards.evaluate().length; i++)
          if (tester.getTopLeft(cards.at(i)).dy == top) i,
      ];
      expect(row, hasLength(columns));
      // The price per unit is as large as the phone asks for, not shrunk to fit.
      final unit = tester.renderObject<RenderBox>(find.textContaining('₹18/100 g').first);
      expect(unit.getTransformTo(null).getMaxScaleOnAxis(), greaterThan(0.95));
      // The cart bar never cuts the amount.
      final amount = tester.renderObject<RenderParagraph>(
        find.descendant(of: find.byType(CartBar), matching: find.text('₹151')),
      );
      expect(amount.size.width, greaterThanOrEqualTo(amount.getMaxIntrinsicWidth(100)));
      expect(find.text('View cart'), findsOneWidget);

      for (final page in [const HomePage(), const CategoriesPage()]) {
        await show(page);
        final name = tester.renderObject<RenderParagraph>(find.text('Personal Care').first);
        // No word is broken in two: the longest one fits the line.
        final word = TextPainter(
          text: TextSpan(text: 'Personal', style: name.text.style),
          textScaler: _AndroidText(factor),
          textDirection: TextDirection.ltr,
        )..layout();
        expect(name.constraints.maxWidth, greaterThanOrEqualTo(word.width));
      }
      await tester.pumpWidget(const SizedBox());
    });
  }
}

/// As Android 14 and later: ordinary text grows, text that is big already doesn't.
class _AndroidText extends TextScaler {
  const _AndroidText(this.factor);
  final double factor;

  @override
  double scale(double fontSize) => fontSize >= 100 ? fontSize : fontSize * factor;

  @override
  double get textScaleFactor => factor;
}
