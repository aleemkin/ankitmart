import 'dart:async';

import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/core/state/delivery_location.dart';
import 'package:ankitmart/core/state/shop.dart';
import 'package:ankitmart/features/shop/catalog/category/category_page.dart';
import 'package:ankitmart/features/shop/catalog/product/product_page.dart';
import 'package:ankitmart/features/shop/catalog/search/search_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/catalog.dart';
import '../../helpers.dart';

/// Lets answers arrive and short animations end. pumpAndSettle would wait for the skeletons.
Future<void> load(WidgetTester tester) async {
  for (var i = 0; i < 5; i++) {
    await tester.pump(const Duration(milliseconds: 120));
  }
}

void main() {
  group('category', () {
    testWidgets('loads the next page near the end of the list', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([categoryJson('Staples')])
        ..products(
          pageJson([for (var i = 0; i < 20; i++) 'Rice $i'], more: true, total: 21),
          category: 'staples',
        )
        ..products(pageJson(['Last one'], page: 2, total: 21), category: 'staples', page: 2);
      await pumpPage(tester, const CategoryPage(slug: 'staples', name: 'Staples'));
      await load(tester);
      expect(find.text('21 items'), findsOneWidget);
      expect(find.text('Rice 0'), findsOneWidget);

      await tester.drag(find.byType(CustomScrollView), const Offset(0, -6000));
      await load(tester);
      await tester.drag(find.byType(CustomScrollView), const Offset(0, -6000));
      await load(tester);
      expect(find.text('Last one'), findsOneWidget);
    });

    testWidgets('switches to another category', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([categoryJson('Staples'), categoryJson('Snacks')])
        ..products(pageJson(['Rice']), category: 'staples')
        ..products(pageJson(['Chips']), category: 'snacks');
      await pumpPage(tester, const CategoryPage(slug: 'staples', name: 'Staples'));
      await load(tester);
      await tester.tap(find.text('Snacks'));
      await tester.pump();
      // Never the old products under the new name.
      expect(find.text('Rice'), findsNothing);
      await load(tester);
      expect(find.text('Chips'), findsOneWidget);
    });

    testWidgets('a new delivery location shows that area only', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([categoryJson('Staples')])
        ..products(pageJson(['Rice']), category: 'staples')
        ..products(pageJson([]), category: 'staples', pincode: '400005');
      await pumpPage(tester, const CategoryPage(slug: 'staples', name: 'Staples'));
      await load(tester);
      DeliveryLocation.to.choose('400005', 'Colaba');
      await tester.pump();
      expect(find.text('Rice'), findsNothing);
      await load(tester);
      expect(find.text('Nothing in this category for your area'), findsOneWidget);
    });

    testWidgets('a category that was switched off says so', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([categoryJson('Snacks')])
        ..products(pageJson([]), category: 'staples');
      await pumpPage(tester, const CategoryPage(slug: 'staples', name: 'Staples'));
      await load(tester);
      expect(find.text("This category isn't available"), findsOneWidget);
    });
  });

  group('search', () {
    testWidgets('asks after a pause, and ignores an answer that is out of date', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([])
        ..products(pageJson(['Milk Powder']), q: 'mi', delay: const Duration(seconds: 2))
        ..products(pageJson(['Mint Leaves']), q: 'mint');
      await pumpPage(tester, const SearchPage());
      expect(find.text('What are you looking for?'), findsOneWidget);

      await tester.enterText(find.byType(TextField), 'mi');
      await tester.pump(const Duration(milliseconds: 400));
      await tester.enterText(find.byType(TextField), 'mint');
      await tester.pump(const Duration(milliseconds: 400));
      await load(tester);
      expect(find.text('Mint Leaves'), findsOneWidget);
      await tester.pump(const Duration(seconds: 3));
      expect(find.text('Milk Powder'), findsNothing);
      expect(find.text('Mint Leaves'), findsOneWidget);
    });

    testWidgets('keeps the last 8 searches, newest first, and forgets one', (tester) async {
      final fakes = await startTest(
        prefs: {...fort, 'recent_searches': '["a1","a2","a3","a4","a5","a6","a7","Milk"]'},
      );
      fakes
        ..categories([])
        ..products(pageJson(['Milk']), q: 'milk')
        ..products(pageJson(['Atta']), q: 'atta');
      await pumpPage(tester, const SearchPage());
      for (final text in ['milk', 'atta']) {
        await tester.enterText(find.byType(TextField), text);
        await tester.testTextInput.receiveAction(TextInputAction.search);
        await load(tester);
      }
      await tester.tap(find.byTooltip('Clear the search'));
      await load(tester);
      expect(find.byIcon(Icons.history_rounded), findsNWidgets(8));
      expect(find.text('Milk'), findsNothing);
      expect(find.text('a7'), findsNothing);
      await tester.tap(find.byTooltip('Remove atta'));
      await tester.pump();
      expect(find.text('atta'), findsNothing);
      expect(find.text('milk'), findsOneWidget);
    });

    testWidgets('nothing found', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([categoryJson('Staples')])
        ..products(pageJson([]), q: 'zzz');
      await pumpPage(tester, const SearchPage());
      await tester.enterText(find.byType(TextField), ' zzz ');
      await load(tester);
      await load(tester);
      expect(find.text('No products match “zzz” in your area'), findsOneWidget);
      expect(find.text('Browse categories'), findsOneWidget);
    });
  });

  group('product', () {
    testWidgets('picks a size and adds it', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([categoryJson('Staples', id: 'c00000000000000000000001')])
        ..products(pageJson(['Toor Dal']), category: 'staples')
        ..oneProduct(
          'basmati-rice',
          productJson(
            variants: [
              variantJson(id: 'small'),
              variantJson(id: 'big', label: '1 kg', price: 17000, mrp: 17000, stock: 4),
            ],
          ),
        );
      await pumpPage(tester, const ProductPage(slug: 'basmati-rice'), size: const Size(400, 1600));
      await load(tester);
      await tester.tap(find.text('1 kg'));
      await tester.pump();
      expect(find.text('Only 4 left'), findsOneWidget);
      await tester.tap(find.text('Add to cart'));
      await tester.pump();
      expect(Cart.to.qtyOf('big'), 1);
      expect(find.text('More from Staples'), findsOneWidget);
      expect(find.text('Toor Dal'), findsOneWidget);
    });

    testWidgets('opens with the size its card showed', (tester) async {
      final fakes = await startTest(prefs: fort);
      final rice = productJson(
        variants: [
          variantJson(id: 'small', label: '1 kg'),
          variantJson(id: 'big', label: '5 kg', price: 60000, mrp: 60000),
        ],
      );
      fakes
        ..categories([categoryJson('Staples')])
        ..products({
          'items': [rice],
          'page': 1,
          'hasMore': false,
          'total': 1,
        }, category: 'staples')
        ..oneProduct('basmati-rice', rice);
      await pumpPage(tester, const CategoryPage(slug: 'staples', name: 'Staples'));
      await load(tester);
      await tester.tap(find.text('1 kg'));
      await tester.pumpAndSettle();
      await tester.tap(find.textContaining('5 kg', findRichText: true));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Basmati Rice'));
      await load(tester);
      await load(tester);
      await tester.tap(find.text('Add to cart'));
      await tester.pump();
      expect([Cart.to.qtyOf('small'), Cart.to.qtyOf('big')], [0, 1]);
    });

    testWidgets('a size that is gone falls back to one in stock', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([])
        ..oneProduct('basmati-rice', productJson());
      await pumpPage(tester, const ProductPage(slug: 'basmati-rice', variantId: 'gone'));
      await load(tester);
      expect(find.text('Add to cart'), findsOneWidget);
      expect(find.text('₹90'), findsWidgets);
    });

    testWidgets('says how it is delivered and paid for right now', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([])
        ..oneProduct('basmati-rice', productJson());
      await pumpPage(tester, const ProductPage(slug: 'basmati-rice'), size: const Size(400, 1600));
      await load(tester);
      expect(find.text('Choose a delivery time'), findsOneWidget);
      expect(find.text('In the time slot you pick at checkout, or by Express'), findsOneWidget);
      expect(find.text('UPI now, or cash or UPI at your door'), findsOneWidget);

      fakes.slots([]);
      unawaited(Shop.to.load());
      await load(tester);
      expect(find.text('Choose a delivery time'), findsNothing);
      expect(find.text('Express delivery'), findsOneWidget);
      expect(find.text('By Express'), findsOneWidget);

      fakes.shop.onGet(
        '/settings/public',
        (server) => server.reply(200, {...settingsJson, 'expressEnabled': false}),
      );
      unawaited(Shop.to.load());
      await load(tester);
      expect(find.text('Express delivery'), findsNothing);
      expect(find.text('Delivery'), findsNothing);
    });

    testWidgets('a screen reader reads it piece by piece', (tester) async {
      final handle = tester.ensureSemantics();
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([categoryJson('Staples', id: 'c00000000000000000000001')])
        ..products(pageJson([]), category: 'staples')
        ..oneProduct('basmati-rice', productJson());
      await pumpPage(tester, const ProductPage(slug: 'basmati-rice'), size: const Size(400, 1600));
      await load(tester);
      expect(
        tester.getSemantics(find.bySemanticsLabel('Staples')),
        isSemantics(isButton: true, hasTapAction: true, label: 'Staples'),
      );
      expect(
        tester.getSemantics(find.bySemanticsLabel('Basmati Rice').first),
        isSemantics(isHeader: true, hasTapAction: false, label: 'Basmati Rice'),
      );
      handle.dispose();
    });

    testWidgets('says when it is sold elsewhere, but not here', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([])
        ..oneProduct('basmati-rice', productJson(), pincode: null)
        ..oneProduct('basmati-rice', notFoundJson, status: 404);
      await pumpPage(tester, const ProductPage(slug: 'basmati-rice'));
      await load(tester);
      expect(find.text('Not sold in Fort (400001)'), findsOneWidget);
      expect(find.text('Add to cart'), findsNothing);
    });

    testWidgets('not found', (tester) async {
      final fakes = await startTest(prefs: fort);
      fakes
        ..categories([])
        ..oneProduct('gone', notFoundJson, status: 404)
        ..oneProduct('gone', notFoundJson, pincode: null, status: 404);
      await pumpPage(tester, const ProductPage(slug: 'gone'));
      await load(tester);
      expect(find.text("This product isn't available"), findsOneWidget);
    });
  });
}
