import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import ForcePasswordChangeGate from "@/components/ForcePasswordChangeGate";
import RoleBasedRedirect from "@/components/RoleBasedRedirect";
import PageTransition from "@/components/PageTransition";
import RouteLoading from "@/components/RouteLoading";
import ServiceStatusBanner from "@/components/ServiceStatusBanner";
import { ROUTER_BASENAME } from "@/utils/basePath";
import Index from "./pages/Index";

// Secondary and portal pages are split into separate chunks so the public
// homepage does not download admin/student/reporting libraries up front.
const StaffHome = lazy(() => import("./components/StaffPages").then(m => ({ default: m.StaffHome })));
const StaffSchedule = lazy(() => import("./components/StaffPages").then(m => ({ default: m.StaffSchedule })));
const Login = lazy(() => import("./pages/Login"));
const StudentLogin = lazy(() => import("./pages/StudentLogin"));
const ForceChangePassword = lazy(() => import("./pages/auth/ForceChangePassword"));
const Register = lazy(() => import("./pages/Register"));
const CheckApplicationStatus = lazy(() => import("./pages/CheckApplicationStatus"));
const NewsPage = lazy(() => import("./pages/NewsPage"));
const About = lazy(() => import("./pages/About"));
const Profile = lazy(() => import("./pages/Profile"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminNews = lazy(() => import("./pages/admin/AdminNews"));
const AdminStudents = lazy(() => import("./pages/admin/AdminStudents"));
const AdminAttendance = lazy(() => import("./pages/admin/AdminAttendance"));
const AdminGrades = lazy(() => import("./pages/admin/AdminGrades"));
const AdminTerm = lazy(() => import("./pages/admin/AdminTerm"));
const AdminSchedule = lazy(() => import("./pages/admin/AdminSchedule"));
const AdminSubjects = lazy(() => import("./pages/admin/AdminSubjects"));
const AdminTeachers = lazy(() => import("./pages/admin/AdminTeachers"));
const AdminRooms = lazy(() => import("./pages/admin/AdminRooms"));
const AdminUserRoles = lazy(() => import("./pages/admin/AdminUserRoles"));
const AdminApplications = lazy(() => import("./pages/admin/AdminApplications"));
const AdminCalendar = lazy(() => import("./pages/admin/AdminCalendar"));
const AdminHeroSlides = lazy(() => import("./pages/admin/AdminHeroSlides"));
const AdminPrograms = lazy(() => import("./pages/admin/AdminPrograms"));
const AcademicCalendarPage = lazy(() => import("./pages/AcademicCalendarPage"));
const ActivitiesCalendarPage = lazy(() => import("./pages/ActivitiesCalendarPage"));
const StudentDashboard = lazy(() => import("./pages/student/StudentDashboard"));
const StudentSchedule = lazy(() => import("./pages/student/StudentSchedule"));
const StudentAttendance = lazy(() => import("./pages/student/StudentAttendance"));
const StudentGrades = lazy(() => import("./pages/student/StudentGrades"));
const StudentDocuments = lazy(() => import("./pages/student/StudentDocuments"));
const TeacherDocuments = lazy(() => import("./pages/teacher/TeacherDocuments"));
const NotFound = lazy(() => import("./pages/NotFound"));
const FindTeachers = lazy(() => import("./pages/FindTeachers"));
const TeacherDetail = lazy(() => import("./pages/TeacherDetail"));
const CoursesPage = lazy(() => import("./pages/CoursesPage"));
const DownloadsPage = lazy(() => import("./pages/DownloadsPage"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const TermsOfUsePage = lazy(() => import("./pages/TermsOfUsePage"));
const SitemapPage = lazy(() => import("./pages/SitemapPage"));
import SnowfallOverlay from "@/components/SnowfallOverlay";
import WelcomeModal from "@/components/WelcomeModal";
import PWAInstallBanner from "@/components/PWAInstallBanner";
import AppUpdateDialog from "@/components/AppUpdateDialog";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false, // Prevent page data from resetting or refetching on browser tab switch
      retry: 1,
    },
  },
});

const isFileProtocol = typeof window !== "undefined" && window.location.protocol === "file:";
const AppRouter = isFileProtocol ? HashRouter : BrowserRouter;
const routerBasename = isFileProtocol ? undefined : (ROUTER_BASENAME || undefined);

const App = () => (
  <ThemeProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <SnowfallOverlay />
        <AppRouter basename={routerBasename}>
          <AuthProvider>
            <ForcePasswordChangeGate>
            <NotificationProvider>
              <WelcomeModal />
              <PWAInstallBanner />
              <AppUpdateDialog />
              <ServiceStatusBanner />
              <Suspense fallback={<RouteLoading />}>
              <Routes>
                <Route path="/" element={<PageTransition><Index /></PageTransition>} />
                <Route path="/grades" element={<Navigate to="/student-login" replace />} />
                <Route path="/news" element={<PageTransition><NewsPage /></PageTransition>} />
                <Route path="/activities-calendar" element={<PageTransition><ActivitiesCalendarPage /></PageTransition>} />
                <Route path="/news/calendar" element={<Navigate to="/activities-calendar" replace />} />
                <Route path="/events-calendar" element={<Navigate to="/activities-calendar" replace />} />
                <Route path="/about" element={<PageTransition><About /></PageTransition>} />
                <Route path="/calendar" element={<PageTransition><AcademicCalendarPage /></PageTransition>} />
                <Route path="/courses" element={<PageTransition><CoursesPage /></PageTransition>} />
                <Route path="/campus-life" element={<Navigate to="/" replace />} />
                <Route path="/life" element={<Navigate to="/" replace />} />
                <Route path="/downloads" element={<PageTransition><DownloadsPage /></PageTransition>} />
                <Route path="/teachers" element={<PageTransition><FindTeachers /></PageTransition>} />
                <Route path="/teacher/:id" element={<PageTransition><TeacherDetail /></PageTransition>} />
                <Route path="/student-portal" element={<Navigate to="/student-login" replace />} />
                <Route path="/reg" element={<Navigate to="/student-login" replace />} />
                <Route path="/elearning" element={<Navigate to="/student-login" replace />} />
                <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
                <Route path="/force-change-password" element={<PageTransition><ForceChangePassword /></PageTransition>} />
                <Route path="/student-login" element={<PageTransition><StudentLogin /></PageTransition>} />
                <Route path="/student-register" element={<Navigate to="/student-login" replace />} />
                {/* Teacher self-registration is disabled; accounts are created only by admins. */}
                <Route path="/auth/signup" element={<Navigate to="/login" replace />} />
                <Route path="/signup" element={<Navigate to="/login" replace />} />
                <Route path="/register" element={<PageTransition><Register /></PageTransition>} />
                <Route path="/check-status" element={<PageTransition><CheckApplicationStatus /></PageTransition>} />
                <Route path="/application-status" element={<PageTransition><CheckApplicationStatus /></PageTransition>} />
                <Route path="/privacy-policy" element={<PageTransition><PrivacyPolicyPage /></PageTransition>} />
                <Route path="/terms-of-use" element={<PageTransition><TermsOfUsePage /></PageTransition>} />
                <Route path="/sitemap" element={<PageTransition><SitemapPage /></PageTransition>} />
                <Route path="/profile" element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                } />

                {/* Role-based redirect after login */}
                <Route path="/redirect" element={
                  <ProtectedRoute>
                    <RoleBasedRedirect />
                  </ProtectedRoute>
                } />

                {/* StaffBoundary checks each dashboard path against the same rules as the sidebar. */}
                <Route path="/dashboard" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <StaffHome><AdminDashboard /></StaffHome>
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/news" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminNews />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/hero-slides" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminHeroSlides />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/students" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminStudents />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/attendance" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminAttendance />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/grades" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminGrades />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/schedule" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <StaffSchedule><AdminSchedule /></StaffSchedule>
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/calendar" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminCalendar />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/activities" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard/term" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminTerm />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/subjects" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminSubjects />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/programs" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminPrograms />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/teachers" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminTeachers />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/rooms" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminRooms />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/user-roles" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminUserRoles />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/applications" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminApplications />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/documents" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <TeacherDocuments />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/database" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard/studio" element={<Navigate to="/dashboard" replace />} />

                {/* Legacy / Direct Teacher Routes -> Redirect seamlessly to /dashboard */}
                <Route path="/teacher" element={<Navigate to="/dashboard" replace />} />
                <Route path="/teacher/schedule" element={<Navigate to="/dashboard/schedule" replace />} />
                <Route path="/teacher/attendance" element={<Navigate to="/dashboard/attendance" replace />} />
                <Route path="/teacher/students" element={<Navigate to="/dashboard/students" replace />} />
                <Route path="/teacher/documents" element={<Navigate to="/dashboard/documents" replace />} />
                <Route path="/teacher/committees" element={<Navigate to="/dashboard/teachers" replace />} />
                <Route path="/teacher/activities" element={<Navigate to="/dashboard" replace />} />

                {/* Student Routes */}
                <Route path="/student" element={
                  <ProtectedRoute requiredRole="student">
                    <StudentDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/student/schedule" element={
                  <ProtectedRoute requiredRole="student">
                    <StudentSchedule />
                  </ProtectedRoute>
                } />
                <Route path="/student/attendance" element={
                  <ProtectedRoute requiredRole="student">
                    <StudentAttendance />
                  </ProtectedRoute>
                } />
                <Route path="/student/grades" element={
                  <ProtectedRoute requiredRole="student">
                    <StudentGrades />
                  </ProtectedRoute>
                } />
                <Route path="/student/documents" element={
                  <ProtectedRoute requiredRole="student">
                    <StudentDocuments />
                  </ProtectedRoute>
                } />

                <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
              </Routes>
              </Suspense>
            </NotificationProvider>
            </ForcePasswordChangeGate>
          </AuthProvider>
        </AppRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
