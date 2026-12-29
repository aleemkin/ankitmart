import { Navigate, Route, Routes } from "react-router";
import { AdminLoginPage } from "./auth/AdminLoginPage.tsx";
import { BannersPage } from "./banners/BannersPage.tsx";
import { CategoriesPage } from "./categories/CategoriesPage.tsx";
import { CustomersPage } from "./customers/CustomersPage.tsx";
import { AdminLayout, RequireAdmin } from "./layout/AdminLayout.tsx";
import { OrderDetailPage } from "./orders/OrderDetailPage.tsx";
import { OrdersPage } from "./orders/OrdersPage.tsx";
import { RefundsPage } from "./orders/RefundsPage.tsx";
import { TodayPage } from "./orders/TodayPage.tsx";
import { UnsettledPage } from "./orders/UnsettledPage.tsx";
import { PincodesPage } from "./pincodes/PincodesPage.tsx";
import { ProductFormPage } from "./products/ProductFormPage.tsx";
import { ProductsPage } from "./products/ProductsPage.tsx";
import { SettingsPage } from "./settings/SettingsPage.tsx";
import { SlotsPage } from "./slots/SlotsPage.tsx";

/** ankitmart.in/admin: the shop's admin panel, downloaded only when opened. */
export function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<AdminLoginPage />} />
      <Route element={<RequireAdmin />}>
        <Route element={<AdminLayout />}>
          <Route index element={<TodayPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderDetailPage />} />
          <Route path="unsettled" element={<UnsettledPage />} />
          <Route path="refunds" element={<RefundsPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/new" element={<ProductFormPage />} />
          <Route path="products/:id" element={<ProductFormPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="pincodes" element={<PincodesPage />} />
          <Route path="banners" element={<BannersPage />} />
          <Route path="slots" element={<SlotsPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
