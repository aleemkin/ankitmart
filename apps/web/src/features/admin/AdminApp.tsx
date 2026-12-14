import { Navigate, Route, Routes } from "react-router";
import { AdminLayout, RequireAdmin } from "./AdminLayout.tsx";
import { AdminLoginPage } from "./AdminLoginPage.tsx";

/** ankitmart.in/admin: the shop's admin panel, downloaded only when opened. */
export function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<AdminLoginPage />} />
      <Route element={<RequireAdmin />}>
        <Route index element={<AdminLayout />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
