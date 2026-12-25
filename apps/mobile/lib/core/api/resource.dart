import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

import 'api.dart';

/// Something loaded from the API: the data, whether it's loading, and what went wrong.
/// Show it with ResourceView. Old data stays on screen while it's loaded again.
class Resource<T> {
  Resource(this._fetch);

  final Future<T> Function() _fetch;
  final data = Rxn<T>();
  final problem = Rxn<ApiProblem>();
  final loading = false.obs;
  int _latest = 0;

  /// Loads it (again). Only the newest call counts, so a slow old answer can't replace a new one.
  /// Never throws: the error is in [problem].
  Future<void> load() async {
    final mine = ++_latest;
    loading.value = true;
    try {
      final result = await _fetch();
      if (mine != _latest) return;
      data.value = result;
      problem.value = null;
    } catch (error) {
      if (mine == _latest) problem.value = ApiProblem.of(error);
    } finally {
      if (mine == _latest) loading.value = false;
    }
  }

  /// Puts in an answer that came from another request, such as the order after cancelling it.
  void set(T value) {
    _latest++;
    data.value = value;
    problem.value = null;
    loading.value = false;
  }

  /// Forgets everything, such as after a logout. An answer still on its way is ignored.
  void reset() {
    _latest++;
    data.value = null;
    problem.value = null;
    loading.value = false;
  }
}

/// A list loaded one page at a time.
class PagedResource<T> {
  PagedResource(this._fetch);

  /// Returns the page's items and whether there are more.
  final Future<(List<T>, bool)> Function(int page) _fetch;

  int _reload = 0;

  late final first = Resource<List<T>>(() async {
    final mine = ++_reload;
    final (items, more) = await _fetch(1);
    if (mine != _reload) return items; // a newer reload decides what comes next
    _page = 1;
    hasMore.value = more;
    moreProblem.value = null; // here too: pulling down to refresh loads only [first]
    return items;
  });
  final hasMore = false.obs;
  final loadingMore = false.obs;
  final moreProblem = Rxn<ApiProblem>();
  int _page = 1;

  List<T> get items => first.data.value ?? const [];

  Future<void> load() {
    moreProblem.value = null;
    return first.load();
  }

  Future<void> loadMore() async {
    if (loadingMore.value || first.loading.value || !hasMore.value) return;
    loadingMore.value = true;
    moreProblem.value = null;
    final before = first.data.value;
    // Reloaded, or another list is shown: this page no longer belongs here, nor does its error.
    bool replaced() => !identical(before, first.data.value) || first.loading.value;
    try {
      final (items, more) = await _fetch(_page + 1);
      if (replaced()) return;
      _page++;
      hasMore.value = more;
      first.data.value = [...?before, ...items];
    } catch (error) {
      if (!replaced()) moreProblem.value = ApiProblem.of(error);
    } finally {
      loadingMore.value = false;
    }
  }
}

/// Tells controllers that the customer came back to the app, so they can load what may have changed:
/// `ever(AppResume.to.count, (_) => orders.load())`.
class AppResume extends GetxService with WidgetsBindingObserver {
  static AppResume get to => Get.find();
  final count = 0.obs;

  @override
  void onInit() {
    super.onInit();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void onClose() {
    WidgetsBinding.instance.removeObserver(this);
    super.onClose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) count.value++;
  }
}
