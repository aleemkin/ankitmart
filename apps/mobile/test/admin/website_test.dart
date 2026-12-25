import 'package:ankitmart/features/admin/website_page.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test("only the shop's own website opens inside admin mode", () {
    bool inside(String url) => isOurWebsite(Uri.parse(url));
    expect(inside('https://ankitmart.in/admin/products'), isTrue);
    expect(inside('http://ankitmart.in/admin'), isFalse);
    expect(inside('https://ankitmart.in.example.com/admin'), isFalse);
    expect(inside('https://ankitmart.in@example.com/admin'), isFalse);
    expect(inside('tel:+919876543210'), isFalse);
  });

  test("Back leaves the website from the admin's first page and from its login", () {
    bool start(String path) => isWebsiteStart(Uri.parse('https://ankitmart.in$path'));
    expect(start('/admin'), isTrue);
    expect(start('/admin/login'), isTrue);
    expect(start('/admin/products'), isFalse);
    expect(isWebsiteStart(Uri.parse('https://example.com/admin')), isFalse);
  });
}
