import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import MyIssues from "../pages/MyIssues";
import MyGroupIssues from "../pages/MyGroupIssues";
import AdminIssues from "../pages/AdminIssues";
import IssueDetail from "../components/issue-detail/IssueDetail";
import Groups from "../components/groups/Groups";
import GroupDetail from "../pages/GroupDetail";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<Navigate to="my-issues" replace />} />

        <Route path="my-issues" element={<MyIssues />} />
        <Route path="group-issues" element={<MyGroupIssues />} />
        <Route path="admin-issues" element={<AdminIssues />} />
        <Route path="groups" element={<Groups />} />
        <Route path="groups/:id" element={<GroupDetail />} />

        <Route
          path="issues/:id"
          element={<IssueDetail mode="admin" />}
        />
      </Route>
    </Routes>
  );
}

export default AppRoutes;