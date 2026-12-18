import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute, RoleRoute } from './routes/ProtectedRoute'
import { LandingPage } from './pages/LandingPage'
import { AboutPage, ContactPage, FeaturesPage, HowItWorksPage } from './pages/public/InfoPages'
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from './pages/auth/AuthPages'
import { DonorDashboardPage } from './pages/donor/DashboardPage'
import { MyDonationsPage } from './pages/donor/MyDonationsPage'
import { AddDonationPage } from './pages/donor/AddDonationPage'
import { TrackOrdersPage } from './pages/donor/TrackOrdersPage'
import { NgoDirectoryPage } from './pages/donor/NgoDirectoryPage'
import { VolunteersPage } from './pages/donor/VolunteersPage'
import { NotificationsPage } from './pages/donor/NotificationsPage'
import { AnalyticsPage } from './pages/donor/AnalyticsPage'
import { SettingsPage } from './pages/donor/SettingsPage'
import { NgoDashboardPage } from './pages/ngo/NgodashboardPage'
import { DonationRequestsPage } from './pages/ngo/DonationRequestsPage'
import { NgoHistoryPage } from './pages/ngo/NgoHistoryPage'
import { RequestPickupPage } from './pages/ngo/RequestPickupPage'
import { MyTasksPage } from './pages/volunteer/MyTasksPage'
import { VolunteerHistoryPage } from './pages/volunteer/VolunteerHistoryPage'
import { VolunteerDashboardPage } from './pages/volunteer/VolunteerDashboardPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage'
import {
  AdminAssessmentsPage,
  AdminDonationsPage,
  AdminFeedbackPage,
  AdminNgoVerificationPage,
  AdminPickupsPage,
  AdminReportsPage,
  AdminSettingsPage,
  AdminUsersPage,
  AdminVolunteersPage,
} from './pages/admin/AdminModulePages'
import {
  NgoProfilePage,
  NgoReceivedPage,
  RoleNotificationsPage,
  VolunteerProfilePage,
  VolunteerRoutesPage,
} from './pages/modules/ModulePages'
import { ngoNav, volunteerNav } from './routes/nav'

function NgoNotifications() {
  return <RoleNotificationsPage items={ngoNav} subtitle="NGO notifications" />
}
function VolunteerNotifications() {
  return <RoleNotificationsPage items={volunteerNav} subtitle="Volunteer notifications" />
}

const donor = (el: React.ReactNode) => (
  <ProtectedRoute><RoleRoute roles={['donor']}>{el}</RoleRoute></ProtectedRoute>
)
const ngo = (el: React.ReactNode) => (
  <ProtectedRoute><RoleRoute roles={['ngo']}>{el}</RoleRoute></ProtectedRoute>
)
const volunteer = (el: React.ReactNode) => (
  <ProtectedRoute><RoleRoute roles={['volunteer']}>{el}</RoleRoute></ProtectedRoute>
)
const admin = (el: React.ReactNode) => (
  <ProtectedRoute><RoleRoute roles={['admin']}>{el}</RoleRoute></ProtectedRoute>
)

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Donor */}
          <Route path="/dashboard" element={donor(<DonorDashboardPage />)} />
          <Route path="/my-donations" element={donor(<MyDonationsPage />)} />
          <Route path="/add-donation" element={donor(<AddDonationPage />)} />
          <Route path="/track-orders" element={donor(<TrackOrdersPage />)} />
          <Route path="/ngo-directory" element={donor(<NgoDirectoryPage />)} />
          <Route path="/volunteers" element={donor(<VolunteersPage />)} />
          <Route path="/notifications" element={donor(<NotificationsPage />)} />
          <Route path="/analytics" element={donor(<AnalyticsPage />)} />
          <Route path="/settings" element={donor(<SettingsPage />)} />

          {/* NGO */}
          <Route path="/ngo" element={ngo(<NgoDashboardPage />)} />
          <Route path="/ngo/received" element={ngo(<NgoReceivedPage />)} />
          <Route path="/ngo/requests" element={ngo(<DonationRequestsPage />)} />
          <Route path="/ngo/history" element={ngo(<NgoHistoryPage />)} />
          <Route path="/ngo/pickup" element={ngo(<RequestPickupPage />)} />
          <Route path="/ngo/profile" element={ngo(<NgoProfilePage />)} />
          <Route path="/ngo/notifications" element={ngo(<NgoNotifications />)} />

          {/* Volunteer */}
          <Route path="/volunteer" element={volunteer(<VolunteerDashboardPage />)} />
          <Route path="/volunteer/tasks" element={volunteer(<MyTasksPage />)} />
          <Route path="/volunteer/history" element={volunteer(<VolunteerHistoryPage />)} />
          <Route path="/volunteer/routes" element={volunteer(<VolunteerRoutesPage />)} />
          <Route path="/volunteer/profile" element={volunteer(<VolunteerProfilePage />)} />
          <Route path="/volunteer/notifications" element={volunteer(<VolunteerNotifications />)} />

          {/* Admin */}
          <Route path="/admin" element={admin(<AdminDashboardPage />)} />
          <Route path="/admin/users" element={admin(<AdminUsersPage />)} />
          <Route path="/admin/ngo-verification" element={admin(<AdminNgoVerificationPage />)} />
          <Route path="/admin/volunteers" element={admin(<AdminVolunteersPage />)} />
          <Route path="/admin/donations" element={admin(<AdminDonationsPage />)} />
          <Route path="/admin/pickups" element={admin(<AdminPickupsPage />)} />
          <Route path="/admin/assessments" element={admin(<AdminAssessmentsPage />)} />
          <Route path="/admin/analytics" element={admin(<AdminAnalyticsPage />)} />
          <Route path="/admin/feedback" element={admin(<AdminFeedbackPage />)} />
          <Route path="/admin/reports" element={admin(<AdminReportsPage />)} />
          <Route path="/admin/settings" element={admin(<AdminSettingsPage />)} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
