import { Navigate, Route, Routes } from "react-router";
import { AdminLayout, RequireAdmin } from "./AdminLayout.tsx";
import { AdminLoginPage } from "./AdminLoginPage.tsx";
import { BannersPage } from "./catalog/BannersPage.tsx";
import { CategoriesPage } from "./catalog/CategoriesPage.tsx";
import { PincodesPage } from "./catalog/PincodesPage.tsx";
import { ProductFormPage } from "./catalog/ProductFormPage.tsx";
import { ProductsPage } from "./catalog/ProductsPage.tsx";
import { SlotsPage } from "./catalog/SlotsPage.tsx";
import { OrderDetailPage } from "./orders/OrderDetailPage.tsx";
import { OrdersPage } from "./orders/OrdersPage.tsx";
import { RefundsPage } from "./orders/RefundsPage.tsx";
import { TodayPage } from "./orders/TodayPage.tsx";
import { CustomersPage } from "./pages/CustomersPage.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";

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
