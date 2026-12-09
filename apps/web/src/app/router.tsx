import { createBrowserRouter } from "react-router";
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
      { path: "*", Component: NotFoundPage },
    ],
  },
]);
