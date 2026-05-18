import { useEffect, useState } from "react";
import { Route, Switch, Redirect } from "wouter";
import { getToken, getUser, getPaToken } from "./lib/auth.js";
import Layout from "./components/Layout.js";
import LoginPage from "./pages/LoginPage.js";
import SignupGymPage from "./pages/SignupGymPage.js";
import SignupMemberPage from "./pages/SignupMemberPage.js";
import DashboardPage from "./pages/DashboardPage.js";
import MembersPage from "./pages/MembersPage.js";
import AttendancePage from "./pages/AttendancePage.js";
import PaymentsPage from "./pages/PaymentsPage.js";
import WorkoutPlansPage from "./pages/WorkoutPlansPage.js";
import BrandingPage from "./pages/BrandingPage.js";
import PlatformAdminLoginPage from "./pages/platform/PlatformAdminLoginPage.js";
import PlatformAdminDashboard from "./pages/platform/PlatformAdminDashboard.js";

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const token = getToken();
  if (!token) return <Redirect to="/login" />;
  return <>{children}</>;
}

function PlatformAdminRoute({ children }: { children: React.ReactNode }) {
  const token = getPaToken();
  if (!token) return <Redirect to="/platform-admin" />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/signup/gym" component={SignupGymPage} />
      <Route path="/signup/member" component={SignupMemberPage} />

      <Route path="/platform-admin">
        {() => {
          const token = getPaToken();
          if (token) return <Redirect to="/platform-admin/dashboard" />;
          return <PlatformAdminLoginPage />;
        }}
      </Route>
      <Route path="/platform-admin/dashboard">
        <PlatformAdminRoute>
          <PlatformAdminDashboard />
        </PlatformAdminRoute>
      </Route>

      <Route path="/">
        {() => {
          const token = getToken();
          if (!token) return <Redirect to="/login" />;
          return <Redirect to="/dashboard" />;
        }}
      </Route>

      <Route path="/dashboard">
        <PrivateRoute>
          <Layout>
            <DashboardPage />
          </Layout>
        </PrivateRoute>
      </Route>

      <Route path="/members">
        <PrivateRoute>
          <Layout>
            <MembersPage />
          </Layout>
        </PrivateRoute>
      </Route>

      <Route path="/attendance">
        <PrivateRoute>
          <Layout>
            <AttendancePage />
          </Layout>
        </PrivateRoute>
      </Route>

      <Route path="/payments">
        <PrivateRoute>
          <Layout>
            <PaymentsPage />
          </Layout>
        </PrivateRoute>
      </Route>

      <Route path="/workout-plans">
        <PrivateRoute>
          <Layout>
            <WorkoutPlansPage />
          </Layout>
        </PrivateRoute>
      </Route>

      <Route path="/branding">
        <PrivateRoute>
          <Layout>
            <BrandingPage />
          </Layout>
        </PrivateRoute>
      </Route>

      <Route>
        <Redirect to="/dashboard" />
      </Route>
    </Switch>
  );
}
