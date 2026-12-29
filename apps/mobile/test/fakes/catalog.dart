import 'package:ankitmart_api/ankitmart_api.dart';

import '../helpers.dart';

const fort = {'location': '{"pincode":"400001","area":"Fort"}'};

Product product({
  String id = 'p1',
  String name = 'Basmati Rice',
  int price = 9000,
  int mrp = 12000,
  int stock = 10,
  List<Map<String, dynamic>>? variants,
}) => Product.fromJson(
  productJson(
    id: id,
    name: name,
    price: price,
    mrp: mrp,
    stock: stock,
    variants: variants ?? [variantJson(id: 'v-$id', price: price, mrp: mrp, stock: stock)],
  ),
);

Map<String, dynamic> categoryJson(String name, {String? id}) => {
  'id': id ?? 'c-$name',
  'name': name,
  'slug': name.toLowerCase(),
  'image': null,
  'sortOrder': 0,
  'isActive': true,
};

/// A page of products, by their names.
Map<String, dynamic> pageJson(List<String> names, {int page = 1, bool more = false, int? total}) =>
    {
      'items': [
        for (final name in names)
          productJson(
            id: 'p-$name',
            name: name,
            variants: [variantJson(id: 'v-$name')],
          ),
      ],
      'page': page,
      'hasMore': more,
      'total': total ?? names.length,
    };

extension CatalogFakes on Fakes {
  void categories(List<Map<String, dynamic>> items) =>
      shop.onGet('/categories', (server) => server.reply(200, {'items': items}));

  void banners(List<Map<String, dynamic>> items) =>
      shop.onGet('/banners', (server) => server.reply(200, {'items': items}));

  void products(
    Map<String, dynamic> answer, {
    String? category,
    String? q,
    int page = 1,
    String pincode = '400001',
    int status = 200,
    Duration? delay,
  }) => shop.onGet(
    '/products',
    (server) => server.reply(status, answer, delay: delay),
    queryParameters: {'page': page, 'pincode': pincode, 'category': ?category, 'q': ?q},
  );

  /// The delivery slots tomorrow. Without any, the shop has switched them all off.
  void slots(List<String> labels) => shop.onGet(
    '/slots',
    (server) => server.reply(200, {
      'days': [
        {'date': '2026-12-23', 'label': 'Today', 'slots': <Object>[]},
        {
          'date': '2026-12-24',
          'label': 'Tomorrow',
          'slots': [
            for (final label in labels) {'id': label, 'label': label},
          ],
        },
      ],
      'express': {'enabled': true, 'fee': 3000},
    }),
  );

  void oneProduct(String slug, Object? answer, {String? pincode = '400001', int status = 200}) =>
      shop.onGet(
        '/products/$slug',
        (server) => server.reply(status, answer),
        queryParameters: {'pincode': ?pincode},
      );
}

const notFoundJson = {
  'error': {'code': 'NOT_FOUND', 'message': 'Product not found'},
};
