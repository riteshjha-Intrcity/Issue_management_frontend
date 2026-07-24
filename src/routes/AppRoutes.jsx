import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import MyIssues from "../pages/MyIssues";
import MyGroupIssues from "../pages/MyGroupIssues";
import AdminIssues from "../pages/AdminIssues";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<Navigate to="my-issues" replace />} />
        <Route path="my-issues" element={<MyIssues />} />
        <Route path="group-issues" element={<MyGroupIssues />} />
        <Route path="admin-issues" element={<AdminIssues />} />
      </Route>
    </Routes>
  );
}

export default AppRoutes;