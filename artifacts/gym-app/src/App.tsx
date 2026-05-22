import { Route, Switch, Redirect } from "wouter";
import { getToken, getPaToken, getUser } from "./lib/auth.js";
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
import StaffPage from "./pages/StaffPage.js";
import NotificationsPage from "./pages/NotificationsPage.js";
import MemberPortalPage from "./pages/MemberPortalPage.js";
import PlatformAdminLoginPage from "./pages/platform/PlatformAdminLoginPage.js";
import PlatformAdminDashboard from "./pages/platform/PlatformAdminDashboard.js";
import TermsPage from "./pages/TermsPage.js";
import PrivacyPage from "./pages/PrivacyPage.js";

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

function GymPage({ component: Component }: { component: React.ComponentType }) {
  return (
    <PrivateRoute>
      <Layout>
        <Component />
      </Layout>
    </PrivateRoute>
  );
}

export default function App() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/signup/gym" component={SignupGymPage} />
      <Route path="/signup/member" component={SignupMemberPage} />
      <Route path="/terms" component={TermsPage} />
      <Route path="/privacy" component={PrivacyPage} />

      <Route path="/member-portal">
        {() => {
          const token = getToken();
          if (!token) return <Redirect to="/login" />;
          return <MemberPortalPage />;
        }}
      </Route>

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
          const user = getUser();
          if (user?.role === "member") return <Redirect to="/member-portal" />;
          return <Redirect to="/dashboard" />;
        }}
      </Route>

      <Route path="/dashboard"><GymPage component={DashboardPage} /></Route>
      <Route path="/members"><GymPage component={MembersPage} /></Route>
      <Route path="/attendance"><GymPage component={AttendancePage} /></Route>
      <Route path="/payments"><GymPage component={PaymentsPage} /></Route>
      <Route path="/workout-plans"><GymPage component={WorkoutPlansPage} /></Route>
      <Route path="/staff"><GymPage component={StaffPage} /></Route>
      <Route path="/branding"><GymPage component={BrandingPage} /></Route>
      <Route path="/alerts"><GymPage component={NotificationsPage} /></Route>

      <Route>
        {() => {
          const user = getUser();
          if (user?.role === "member") return <Redirect to="/member-portal" />;
          return <Redirect to="/dashboard" />;
        }}
      </Route>
    </Switch>
  );
}
