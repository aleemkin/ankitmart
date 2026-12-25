import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:dio/dio.dart';

import '../env.dart';
import 'session.dart';

/// An error from the API, with a message that can be shown to the customer as it is.
class ApiProblem implements Exception {
  const ApiProblem(this.message, {this.code, this.status = 0, this.issues = const []});

  static const offline = ApiProblem(
    "Can't reach AnkitMart. Check your internet, or try again in a few minutes.",
  );
  static const failed = ApiProblem('Something went wrong. Please try again.', status: 500);

  final String message;

  /// Null when the API didn't answer.
  final ErrorCode? code;
  final int status;
  final List<FieldIssue> issues;

  bool get isOffline => status == 0;

  /// The message for one form field, such as "phone".
  String? issue(String path) =>
      issues.where((issue) => issue.path == path).map((issue) => issue.message).firstOrNull;

  /// Turns anything a request can throw into an ApiProblem.
  static ApiProblem of(Object error) {
    if (error is ApiProblem) return error;
    if (error is! DioException) return failed;
    if (error.error is ApiProblem) return error.error! as ApiProblem;
    final response = error.response;
    if (response == null) return offline;
    try {
      final body = ApiError.fromJson(response.data as Map<String, dynamic>).error;
      return ApiProblem(
        body.message,
        code: body.code,
        status: response.statusCode ?? 500,
        issues: body.issues ?? const [],
      );
    } catch (_) {
      // Not the API's own error, such as a page from the tunnel while the server is down.
      return (response.statusCode ?? 0) >= 502 ? offline : failed;
    }
  }

  @override
  String toString() => message;
}

/// Runs one request of the generated client and returns its body. Throws only [ApiProblem].
///
///     final page = await call(() => shopApi.catalog.productsGet(pincode: pincode));
Future<T> call<T>(Future<Response<T>> Function() request) async {
  try {
    return (await request()).data as T;
  } catch (error) {
    throw ApiProblem.of(error);
  }
}

/// The generated API client for one login: the customer's or the admin's.
class Api {
  Api(this.session, {Dio? dio}) : dio = dio ?? newDio() {
    this.dio.interceptors.add(_AuthInterceptor(session, this.dio));
  }

  final Session session;
  final Dio dio;

  late final account = AccountApi(dio);
  late final auth = AuthApi(dio);
  late final catalog = CatalogApi(dio);
  late final orders = OrdersApi(dio);
  late final adminAuth = AdminAuthApi(dio);
  late final adminDelivery = AdminDeliveryApi(dio);
  late final adminNotifications = AdminNotificationsApi(dio);
  late final adminOrders = AdminOrdersApi(dio);

  static Dio newDio() => Dio(
    BaseOptions(
      baseUrl: Env.apiUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 20),
      sendTimeout: const Duration(seconds: 20),
    ),
  );
}

/// Calls made by the shop, as the logged-in customer (or anonymously).
late Api shopApi;

/// Calls made by admin mode.
late Api adminApi;

/// Sends the access token. When it has expired (401), refreshes it once and sends the request
/// again. A read that fails for lack of a connection is tried once more.
class _AuthInterceptor extends Interceptor {
  _AuthInterceptor(this._session, this._dio);

  static const _retried = 'retried';
  final Session _session;
  final Dio _dio;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final token = _session.accessToken;
    if (token != null) options.headers['Authorization'] = 'Bearer $token';
    handler.next(options);
  }

  @override
  Future<void> onError(DioException err, ErrorInterceptorHandler handler) async {
    final options = err.requestOptions;
    if (options.extra[_retried] == true) return handler.next(err);

    final sent = options.headers['Authorization'];
    final expired = err.response?.statusCode == 401 && sent != null;
    final dropped =
        options.method == 'GET' &&
        (err.type == DioExceptionType.connectionError ||
            err.type == DioExceptionType.connectionTimeout);
    if (!expired && !dropped) return handler.next(err);

    if (expired && sent == 'Bearer ${_session.accessToken}') {
      try {
        if (!await _session.refresh()) return handler.next(err); // logged out
      } on ApiProblem catch (problem) {
        // The login couldn't be checked, so "please log in again" would be wrong.
        return handler.next(err.copyWith(error: problem));
      }
    }
    if (expired && _session.accessToken == null) return handler.next(err);
    try {
      options.extra[_retried] = true;
      handler.resolve(await _dio.fetch<Object?>(options));
    } on DioException catch (again) {
      handler.next(again);
    }
  }
}
