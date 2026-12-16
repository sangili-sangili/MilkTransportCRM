import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout, ProtectedRoute } from '../components/layout';
import { LoginPage } from '../pages/auth/LoginPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { MilkReportsPage } from '../pages/milk-reports/MilkReportsPage';
import { EnquiriesPage } from '../pages/enquiries/EnquiriesPage';
import { UsersPage } from '../pages/users/UsersPage';
import { PaymentsPage } from '../pages/payments/PaymentsPage';
import { AccountsPage } from '../pages/accounts/AccountsPage';
import { ReportsPage } from '../pages/reports/ReportsPage';
import { RbacPage } from '../pages/rbac/RbacPage';
import { SettingsPage } from '../pages/settings/SettingsPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <ProtectedRoute menuKey="dashboard">
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="milk-reports"
            element={
              <ProtectedRoute menuKey="milk_reports">
                <MilkReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="enquiries"
            element={
              <ProtectedRoute menuKey="enquiries">
                <EnquiriesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="users"
            element={
              <ProtectedRoute menuKey="users">
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="payments"
            element={
              <ProtectedRoute menuKey="payments">
                <PaymentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="accounts"
            element={
              <ProtectedRoute menuKey="accounts">
                <AccountsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="reports"
            element={
              <ProtectedRoute menuKey="reports">
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="rbac"
            element={
              <ProtectedRoute menuKey="rbac">
                <RbacPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="settings"
            element={
              <ProtectedRoute menuKey="settings">
                <SettingsPage />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
