import { createBrowserRouter } from "react-router";
import { CartPage } from "@/features/shop/cart/CartPage.tsx";
import { CategoryPage } from "@/features/shop/catalog/CategoryPage.tsx";
import { ProductPage } from "@/features/shop/catalog/ProductPage.tsx";
import { SearchPage } from "@/features/shop/catalog/SearchPage.tsx";
import { CategoriesPage } from "@/features/shop/home/CategoriesPage.tsx";
import { HomePage } from "@/features/shop/home/HomePage.tsx";
import { ShopLayout } from "@/features/shop/layout/ShopLayout.tsx";
import { NotFoundPage, RouteError } from "@/features/shop/pages/NotFoundPage.tsx";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: ShopLayout,
    ErrorBoundary: RouteError,
    children: [
      { index: true, Component: HomePage },
      { path: "categories", Component: CategoriesPage },
      { path: "c/:slug", Component: CategoryPage },
      { path: "search", Component: SearchPage },
      { path: "p/:slug", Component: ProductPage },
      { path: "cart", Component: CartPage },
      { path: "*", Component: NotFoundPage },
    ],
  },
]);
