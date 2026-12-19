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
import { ROUTER_BASENAME } from "@/utils/basePath";
import Index from "./pages/Index";

import Login from "./pages/Login";
import StudentLogin from "./pages/StudentLogin";

import ForceChangePassword from "./pages/auth/ForceChangePassword";
import Register from "./pages/Register";
import CheckApplicationStatus from "./pages/CheckApplicationStatus";
import NewsPage from "./pages/NewsPage";
import About from "./pages/About";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminNews from "./pages/admin/AdminNews";
import AdminStudents from "./pages/admin/AdminStudents";
import AdminAttendance from "./pages/admin/AdminAttendance";
import AdminGrades from "./pages/admin/AdminGrades";
import AdminSchedule from "./pages/admin/AdminSchedule";
import AdminSubjects from "./pages/admin/AdminSubjects";
import AdminTeachers from "./pages/admin/AdminTeachers";
import AdminRooms from "./pages/admin/AdminRooms";
import AdminUserRoles from "./pages/admin/AdminUserRoles";
import AdminApplications from "./pages/admin/AdminApplications";
import AdminCalendar from "./pages/admin/AdminCalendar";
import AdminHeroSlides from "./pages/admin/AdminHeroSlides";
import AdminPrograms from "./pages/admin/AdminPrograms";
import AcademicCalendarPage from "./pages/AcademicCalendarPage";
import ActivitiesCalendarPage from "./pages/ActivitiesCalendarPage";
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentSchedule from "./pages/student/StudentSchedule";
import StudentAttendance from "./pages/student/StudentAttendance";
import StudentGrades from "./pages/student/StudentGrades";
import StudentDocuments from "./pages/student/StudentDocuments";
import TeacherDocuments from "./pages/teacher/TeacherDocuments";
import NotFound from "./pages/NotFound";
import FindTeachers from "./pages/FindTeachers";
import TeacherDetail from "./pages/TeacherDetail";
import CoursesPage from "./pages/CoursesPage";
import DownloadsPage from "./pages/DownloadsPage";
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

                {/* Teacher & Staff Management Routes (สิทธิ์สำหรับอาจารย์และบุคลากร 100% ใช้งานร่วมกับแอดมิน) */}
                <Route path="/dashboard" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminDashboard />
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
                    <AdminSchedule />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/calendar" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminCalendar />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/activities" element={<Navigate to="/dashboard" replace />} />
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
                <Route path="/dashboard/database" element={
                  <ProtectedRoute requiredRole={['teacher', 'admin']}>
                    <AdminDashboard initialTab="studio" />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/studio" element={<Navigate to="/dashboard/database" replace />} />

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
            </NotificationProvider>
            </ForcePasswordChangeGate>
          </AuthProvider>
        </AppRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
