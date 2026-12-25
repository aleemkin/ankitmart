import 'dart:async';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/api/resource.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  late List<Completer<(List<String>, bool)>> asked;
  late PagedResource<String> pages;

  setUp(() async {
    asked = [];
    pages = PagedResource((page) {
      asked.add(Completer());
      return asked.last.future;
    });
    final loaded = pages.load();
    asked.last.complete((['a'], true));
    await loaded;
  });

  test('a failed page says so, until the list is loaded again', () async {
    final more = pages.loadMore();
    asked.last.completeError(ApiProblem.offline);
    await more;
    expect(pages.moreProblem.value, ApiProblem.offline);
    // Pulling down to refresh loads only the first page.
    final again = pages.first.load();
    asked.last.complete((['b'], true));
    await again;
    expect(pages.moreProblem.value, isNull);
  });

  test('a page of a replaced list that fails late says nothing under the new one', () async {
    final old = pages.loadMore();
    final oldPage = asked.last;
    pages.first.reset();
    final loaded = pages.load();
    asked.last.complete((['new'], true));
    await loaded;
    oldPage.completeError(ApiProblem.failed);
    await old;
    expect(pages.moreProblem.value, isNull);
    final more = pages.loadMore();
    asked.last.complete((['newer'], false));
    await more;
    expect(pages.items, ['new', 'newer']);
  });
}
