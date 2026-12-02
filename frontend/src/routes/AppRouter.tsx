import { Navigate, Route, Routes, useParams } from "react-router-dom";
import HomePage from "../pages/Home";
import LoginPage from "../pages/auth/Login";
import RegisterPage from "../pages/auth/Register";
import ForgotPasswordPage from "../pages/auth/Forgot_Password";
import VerifyEmailPage from "../pages/auth/VerifyEmail";
import MasterLayout from "../pages/theme/user/MasterLayout";
import PublicTripsPage from "../pages/trips/PublicTripsPage";
import MyTripsPage from "../pages/trips/MyTripsPage";
import MyRegistrationsPage from "../pages/trips/MyRegistrationsPage";
import NewTripPage from "../pages/trips/NewTripPage";
import TripDetailPage from "../pages/trips/TripDetailPage";
import TripToolsPage from "../pages/trips/TripToolsPage.tsx";
import DestinationsPage from "../pages/destinations/DestinationsPage";
import DestinationDetailPage from "../pages/destinations/DestinationDetailPage";
import EventsPage from "../pages/events/EventsPage";
import EventsCalendarPage from "../pages/events/EventsCalendarPage";
import EventsMapPage from "../pages/events/EventsMapPage";
import GuidesPage from "../pages/guides/GuidesPage";
import GuideDetailPage from "../pages/guides/GuideDetailPage";
import ToursPage from "../pages/tours/ToursPage";
import TourDetailPage from "../pages/tours/TourDetailPage";
import PricingPage from "../pages/pricing/PricingPage";
import InfoPage from "../pages/info/InfoPage";
import BecomeGuidePage from "../pages/info/BecomeGuidePage";
import NotFoundPage from "../pages/404";
import ForbiddenPage from "../pages/403";
import ProfilePage from "../pages/profile/ProfilePage";
import AdminLayout from "../pages/admin/AdminLayout";
import AdminDashboardPage from "../pages/admin/DashboardPage";
import AdminUsersPage from "../pages/admin/UsersPage";
import AdminGuidesPage from "../pages/admin/GuidesPage";
import AdminContentPage from "../pages/admin/ContentPage";
import AdminToursPage from "../pages/admin/ToursPage";
import AdminTransactionsPage from "../pages/admin/TransactionsPage";
import TransactionsPage from "../pages/payments/TransactionsPage";
import MasterLayoutGuide from "../pages/theme/guides/MasterLayoutGuide";
import GuideDashBoard from "../pages/guides/GuideDashBoard";
import GuideBookingsPage from "../pages/guides/GuideBookingsPage";
import GuideToursPage from "../pages/guides/GuideToursPage";
import GuideMessagesPage from "../pages/guides/GuideMessagesPage";
import GuideProfilePage from "../pages/guides/GuideProfilePage";
import { useAuth } from "../store/auth";

function HomeRoute() {
  const user = useAuth((state) => state.user);
  if (user?.role === "admin") return <Navigate to="/admin" replace />;
  if (user?.role === "guide") return <Navigate to="/guide" replace />;
  return <HomePage />;
}

function DestinationEventsRedirect() {
  const { slug } = useParams();
  return <DestinationDetailPage key={slug} />;
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="guides" element={<AdminGuidesPage />} />
        <Route path="content" element={<AdminContentPage />} />
        <Route path="tours" element={<AdminToursPage />} />
        <Route path="transactions" element={<AdminTransactionsPage />} />
      </Route>
      <Route path="/guide" element={<MasterLayoutGuide />}>
        <Route index element={<GuideDashBoard />} />
        <Route path="bookings" element={<GuideBookingsPage />} />
        <Route path="tours" element={<GuideToursPage />} />
        <Route path="messages" element={<GuideMessagesPage />} />
        <Route path="profile" element={<GuideProfilePage />} />
      </Route>
      <Route element={<MasterLayout />}>
        <Route index element={<HomeRoute />} />
        <Route path="/trips/public" element={<PublicTripsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/trips/mine" element={<MyTripsPage />} />
        <Route path="/trips/registrations" element={<MyRegistrationsPage />} />
        <Route path="/trips/new" element={<NewTripPage />} />
        <Route path="/trips/:id" element={<TripDetailPage />} />
        <Route path="/trips/:id/tools" element={<TripToolsPage />} />
        <Route path="/destinations" element={<DestinationsPage />} />
        <Route path="/destinations/:slug" element={<DestinationDetailPage />} />
        <Route path="/destinations/:slug/events" element={<DestinationEventsRedirect />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/calendar" element={<EventsCalendarPage />} />
        <Route path="/events/map" element={<EventsMapPage />} />
        <Route path="/guides" element={<GuidesPage />} />
        <Route path="/guides/:id" element={<GuideDetailPage />} />
        <Route path="/tours" element={<ToursPage />} />
        <Route path="/tours/:id" element={<TourDetailPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/payments" element={<TransactionsPage />} />
        <Route path="/info" element={<InfoPage kind="about" />} />
        <Route path="/about" element={<InfoPage kind="about" />} />
        <Route path="/become-guide" element={<BecomeGuidePage />} />
        <Route path="/terms" element={<InfoPage kind="terms" />} />
        <Route path="/privacy" element={<InfoPage kind="privacy" />} />
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
