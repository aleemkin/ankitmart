import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router";
import { PageSpinner } from "@/components/states.tsx";
import { CartPage } from "@/features/shop/cart/CartPage.tsx";
import { CategoryPage } from "@/features/shop/catalog/CategoryPage.tsx";
import { ProductPage } from "@/features/shop/catalog/ProductPage.tsx";
import { SearchPage } from "@/features/shop/catalog/SearchPage.tsx";
import { CategoriesPage } from "@/features/shop/home/CategoriesPage.tsx";
import { HomePage } from "@/features/shop/home/HomePage.tsx";
import { ShopLayout } from "@/features/shop/layout/ShopLayout.tsx";
import { NotFoundPage, RouteError } from "@/features/shop/pages/NotFoundPage.tsx";

/**
 * A page downloaded only when it's opened. Browsing (home, categories, search, product, cart)
 * loads with the site; the rest comes when needed.
 */
function lazyPage<M>(load: () => Promise<M>, name: keyof M) {
  return async () => ({ Component: (await load())[name] as ComponentType });
}

/** While the first page downloads, and if it crashes. */
const shell = { HydrateFallback: PageSpinner, ErrorBoundary: RouteError };

export const router = createBrowserRouter([
  {
    path: "/",
    Component: ShopLayout,
    ...shell,
    children: [
      { index: true, Component: HomePage },
      { path: "categories", Component: CategoriesPage },
      { path: "c/:slug", Component: CategoryPage },
      { path: "search", Component: SearchPage },
      { path: "p/:slug", Component: ProductPage },
      { path: "cart", Component: CartPage },
      {
        path: "privacy",
        lazy: lazyPage(() => import("@/features/shop/pages/PrivacyPage.tsx"), "PrivacyPage"),
      },
      // Also the account deletion link in the Play Store listing, so it opens without login.
      {
        path: "account/delete",
        lazy: lazyPage(
          () => import("@/features/shop/account/DeleteAccountPage.tsx"),
          "DeleteAccountPage",
        ),
      },
      {
        lazy: lazyPage(() => import("@/features/shop/auth/RequireLogin.tsx"), "RequireLogin"),
        children: [
          {
            path: "checkout",
            lazy: lazyPage(
              () => import("@/features/shop/checkout/CheckoutPage.tsx"),
              "CheckoutPage",
            ),
          },
          {
            path: "orders",
            lazy: lazyPage(() => import("@/features/shop/orders/OrdersPage.tsx"), "OrdersPage"),
          },
          {
            path: "orders/:id",
            lazy: lazyPage(() => import("@/features/shop/orders/OrderPage.tsx"), "OrderPage"),
          },
          {
            path: "account",
            lazy: lazyPage(() => import("@/features/shop/account/AccountPage.tsx"), "AccountPage"),
          },
          {
            path: "account/addresses/new",
            lazy: lazyPage(
              () => import("@/features/shop/account/AddressFormPage.tsx"),
              "AddressFormPage",
            ),
          },
          {
            path: "account/addresses/:id",
            lazy: lazyPage(
              () => import("@/features/shop/account/AddressFormPage.tsx"),
              "AddressFormPage",
            ),
          },
        ],
      },
      { path: "*", Component: NotFoundPage },
    ],
  },
  {
    path: "/login",
    ...shell,
    lazy: lazyPage(() => import("@/features/shop/auth/LoginPage.tsx"), "LoginPage"),
  },
  {
    // The admin panel is a separate download, so customers never load admin code.
    path: "/admin/*",
    ...shell,
    lazy: lazyPage(() => import("@/features/admin/AdminApp.tsx"), "AdminApp"),
  },
]);
