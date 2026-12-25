import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/features/shop/catalog/add_button.dart';
import 'package:ankitmart/features/shop/catalog/product_card.dart';
import 'package:ankitmart/features/shop/catalog/product_list_tile.dart';
import 'package:ankitmart/features/shop/location/location_sheet.dart';
import 'package:ankitmart_api/ankitmart_api.dart' show Product;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/catalog.dart';
import '../../helpers.dart';

Widget card(Product product, {double width = 150}) => Scaffold(
  body: Align(
    child: Builder(
      builder: (context) => SizedBox(
        width: width,
        height: ProductCard.extent(context, width),
        child: ProductCard(product: product),
      ),
    ),
  ),
);

Finder button(String label) => find.bySemanticsLabel(label);

/// Shows it, and lets the app's services finish starting.
Future<void> show(WidgetTester tester, Widget page, {Size size = const Size(400, 850)}) async {
  await pumpPage(tester, page, size: size);
  await tester.pump(const Duration(milliseconds: 100));
}

void main() {
  testWidgets('the + adds, opens into a stepper, and going below 1 removes', (tester) async {
    await startTest(prefs: fort);
    await show(tester, card(product()));
    expect(find.text('Save ₹30'), findsOneWidget);
    expect(find.text('₹120'), findsOneWidget);

    await tester.tap(button('Add Basmati Rice 500 g to cart'));
    await tester.pumpAndSettle();
    await tester.tap(button('Add one more Basmati Rice 500 g'));
    await tester.pumpAndSettle();
    expect(Cart.to.qtyOf('v-p1'), 2);
    expect(find.text('2'), findsOneWidget);

    await tester.tap(button('Remove one Basmati Rice 500 g'));
    await tester.tap(button('Remove one Basmati Rice 500 g'));
    await tester.pumpAndSettle();
    expect(Cart.to.items, isEmpty);
    expect(button('Add Basmati Rice 500 g to cart'), findsOneWidget);
  });

  testWidgets('without a delivery location it asks for one instead of adding', (tester) async {
    await startTest();
    await show(tester, card(product()));
    await tester.tap(button('Add Basmati Rice 500 g to cart'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 600));
    expect(find.byType(LocationSheet), findsOneWidget);
    expect(Cart.to.items, isEmpty);
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('never more than the stock, and it says why', (tester) async {
    await startTest(prefs: fort);
    await show(tester, card(product(stock: 2)));
    expect(find.text('Only 2 left'), findsOneWidget);
    await tester.tap(button('Add Basmati Rice 500 g to cart'));
    await tester.pumpAndSettle();
    for (var i = 0; i < 3; i++) {
      await tester.tap(button('Add one more Basmati Rice 500 g'));
      await tester.pump();
    }
    expect(Cart.to.qtyOf('v-p1'), 2);
    expect(find.text('Only 2 available'), findsOneWidget);
  });

  testWidgets('never more than 50 of one size', (tester) async {
    await startTest(prefs: fort);
    final rice = product(stock: 500);
    Cart.to.add(CartItem.of(rice, rice.variants.first, qty: 50));
    await show(
      tester,
      Scaffold(
        body: AddButton(product: rice, variant: rice.variants.first, large: true),
      ),
    );
    await tester.tap(button('Add one more Basmati Rice 500 g'));
    await tester.pump();
    expect(Cart.to.qtyOf('v-p1'), 50);
    expect(find.text('You can order up to 50 of one item'), findsOneWidget);
  });

  testWidgets('out of stock: no +, and no saving when it sells at MRP', (tester) async {
    await startTest(prefs: fort);
    await show(tester, card(product(stock: 0, mrp: 9000)));
    expect(find.text('Out of stock'), findsOneWidget);
    expect(button('Add Basmati Rice 500 g to cart'), findsNothing);
    expect(find.textContaining('Save'), findsNothing);
  });

  testWidgets('several sizes: starts with one in stock, and the sheet adds another', (
    tester,
  ) async {
    await startTest(prefs: fort);
    await show(
      tester,
      card(
        product(
          variants: [
            variantJson(id: 'small', stock: 0),
            variantJson(id: 'big', label: '1 kg', price: 16000, mrp: 16000),
            variantJson(id: 'huge', label: '5 kg', price: 70000, mrp: 80000),
          ],
        ),
      ),
    );
    expect(find.text('1 kg'), findsOneWidget);
    await tester.tap(find.text('1 kg'));
    await tester.pumpAndSettle();
    // Every size, all per kg.
    for (final unit in ['₹180/kg', '₹160/kg', '₹140/kg']) {
      expect(find.textContaining(unit, findRichText: true), findsOneWidget);
    }
    await tester.tap(button('Add Basmati Rice 5 kg to cart'));
    await tester.pumpAndSettle();
    await tester.tapAt(const Offset(200, 20));
    await tester.pumpAndSettle();
    // The card now shows the size that's in the cart.
    expect(find.text('5 kg'), findsOneWidget);
    expect(Cart.to.qtyOf('huge'), 1);
  });

  testWidgets('long names and prices fit at large text on a small phone', (tester) async {
    await startTest(prefs: fort);
    final big = product(
      name: 'Daawat Rozana Super Extra Long Grain Aged Basmati Rice for Biryani and Pulao',
      price: 10000000,
      mrp: 12000000,
      stock: 3,
      variants: [
        variantJson(id: 'a', price: 10000000, mrp: 12000000, stock: 3),
        variantJson(id: 'b', label: 'Festive tin of 24 jars with a gift box'),
      ],
    );
    Cart.to.add(CartItem.of(big, big.variants.first));
    await show(
      tester,
      MediaQuery.withClampedTextScaling(
        minScaleFactor: 1.3,
        child: Column(
          children: [
            Expanded(child: card(big, width: 148)),
            Builder(
              builder: (context) => SizedBox(
                height: ProductListTile.extent(context),
                child: Material(child: ProductListTile(product: big)),
              ),
            ),
          ],
        ),
      ),
      size: const Size(360, 800),
    );
    await tester.pump(const Duration(milliseconds: 300));
    expect(tester.takeException(), isNull);
    expect(find.text('₹1,00,000'), findsNWidgets(2));
  });
}
