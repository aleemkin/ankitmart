import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

import 'core/api/api.dart';
import 'features/admin/login/admin_login_page.dart';
import 'features/admin/order/admin_order_page.dart';
import 'features/admin/website_page.dart';
import 'features/shop/account/addresses/address_form_page.dart';
import 'features/shop/account/addresses/addresses_page.dart';
import 'features/shop/account/delete_account_page.dart';
import 'features/shop/account/privacy_page.dart';
import 'features/shop/auth/login_page.dart';
import 'features/shop/cart/cart_page.dart';
import 'features/shop/catalog/category/category_page.dart';
import 'features/shop/catalog/product/product_page.dart';
import 'features/shop/catalog/search/search_page.dart';
import 'features/shop/checkout/checkout_page.dart';
import 'features/shop/layout/shop_shell.dart';
import 'features/shop/location/location_sheet.dart';
import 'features/shop/orders/order_page.dart';
import 'features/shop/orders/tracking/tracking_page.dart';

/// Every way to open a page, in one place.
abstract final class Go {
  static Future<T?> _open<T>(Widget page) async =>
      await Get.to<T>(() => page, preventDuplicates: false);

  /// Opens the page only for a logged-in customer; others log in first.
  static Future<void> _private(Widget page) async {
    if (shopApi.session.loggedIn.value || await login()) await _open<void>(page);
  }

  /// Opens the product with the size the customer was just looking at.
  static Future<void> product(String slug, String variantId) =>
      _open(ProductPage(slug: slug, variantId: variantId));
  static Future<void> category(String slug, String name) =>
      _open(CategoryPage(slug: slug, name: name));
  static Future<void> search() => _open(const SearchPage());
  static Future<void> cart() => _open(const CartPage());
  static Future<void> checkout() => _private(const CheckoutPage());
  static Future<void> order(String id) => _private(OrderPage(id: id));
  static Future<void> tracking(String id) => _private(TrackingPage(id: id));
  static Future<void> addresses() => _private(const AddressesPage());

  /// Adds an address, or edits [id]. Returns the saved address's id, or null if it was closed.
  static Future<String?> addressForm({String? id}) => _open<String>(AddressFormPage(id: id));

  /// Picks the delivery location. [reason] says why it's asked, if the customer didn't open it.
  static Future<void> location({String? reason}) =>
      LocationSheet.show(Get.context!, reason: reason);
  static Future<void> privacy() => _open(const PrivacyPage());
  static Future<void> deleteAccount() => _open(const DeleteAccountPage());

  /// True once the customer has logged in (and given their name, if it was asked).
  static Future<bool> login() async => await _open<bool>(const LoginPage()) ?? false;

  /// Back to the shop's tabs, such as after placing an order or logging out.
  static void shop({ShopTab tab = ShopTab.home}) {
    Get.until((route) => route.isFirst);
    ShopShell.tab.value = tab;
  }

  /// [ended] says why it's asked, when the last login ended by itself.
  static Future<void> adminLogin({String? ended}) => _open(AdminLoginPage(ended: ended));
  static Future<void> adminOrder(String id) => _open(AdminOrderPage(id: id));

  /// The website's admin panel, inside the app. [path] is where it opens, such as /admin/refunds.
  static Future<void> adminWebsite([String path = '/admin']) => _open(WebsitePage(path: path));
}
