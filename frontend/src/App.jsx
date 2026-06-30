import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import { ToastProvider } from './contexts/ToastContext.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { PublicRoute } from './routes/PublicRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';

// Core pages
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Unauthorized from './pages/Unauthorized.jsx';
import NotFound from './pages/NotFound.jsx';
import Profile from './pages/student/Profile.jsx';
import Notifications from './pages/student/Notifications.jsx';

// Student pages
import StudentClubs from './pages/student/Clubs.jsx';
import StudentClubDetails from './pages/student/ClubDetails.jsx';
import StudentJoinRequests from './pages/student/JoinRequests.jsx';
import StudentEvents from './pages/student/Events.jsx';
import StudentEventDetails from './pages/student/EventDetails.jsx';
import StudentMyRegistrations from './pages/student/MyRegistrations.jsx';
import StudentAttendance from './pages/student/Attendance.jsx';
import StudentCredits from './pages/student/Credits.jsx';

// Head pages
import HeadJoinRequests from './pages/head/JoinRequests.jsx';
import HeadMembers from './pages/head/Members.jsx';
import HeadEvents from './pages/head/Events.jsx';
import HeadCreateEvent from './pages/head/CreateEvent.jsx';
import HeadEditEvent from './pages/head/EditEvent.jsx';
import HeadAttendanceApproval from './pages/head/AttendanceApproval.jsx';
import HeadReports from './pages/head/Reports.jsx';
import HeadEventDashboard from './pages/head/EventDashboard.jsx';

// Dynamic branches based on user role
const EventsBranch = () => {
  const { user } = useAuth();
  return user?.role === 'head' ? <HeadEvents /> : <StudentEvents />;
};

const JoinRequestsBranch = () => {
  const { user } = useAuth();
  return user?.role === 'head' ? <HeadJoinRequests /> : <StudentJoinRequests />;
};

// Create TanStack Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <ToastProvider>
          <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route 
              path="/login" 
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              } 
            />
            <Route 
              path="/register" 
              element={
                <PublicRoute>
                  <Register />
                </PublicRoute>
              } 
            />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Protected Dashboard Routes */}
            <Route 
              path="/*" 
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Routes>
                      {/* Shared Dashboard */}
                      <Route path="/" element={<Navigate to="/dashboard" replace />} />
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/notifications" element={<Notifications />} />
                      
                      {/* Dynamic Role Branches */}
                      <Route path="/events" element={<EventsBranch />} />
                      <Route path="/join-requests" element={<JoinRequestsBranch />} />

                      {/* Student Specific Routes */}
                      <Route 
                        path="/clubs" 
                        element={
                          <ProtectedRoute allowedRoles={['student']}>
                            <StudentClubs />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/clubs/:clubId" 
                        element={
                          <ProtectedRoute allowedRoles={['student']}>
                            <StudentClubDetails />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/events/:id" 
                        element={
                          <ProtectedRoute allowedRoles={['student']}>
                            <StudentEventDetails />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/my-registrations" 
                        element={
                          <ProtectedRoute allowedRoles={['student']}>
                            <StudentMyRegistrations />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/attendance" 
                        element={
                          <ProtectedRoute allowedRoles={['student']}>
                            <StudentAttendance />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/credits" 
                        element={
                          <ProtectedRoute allowedRoles={['student']}>
                            <StudentCredits />
                          </ProtectedRoute>
                        } 
                      />

                      {/* Head Specific Routes */}
                      <Route 
                        path="/members" 
                        element={
                          <ProtectedRoute allowedRoles={['head']}>
                            <HeadMembers />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/events/create" 
                        element={
                          <ProtectedRoute allowedRoles={['head']}>
                            <HeadCreateEvent />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/events/:eventId/dashboard" 
                        element={
                          <ProtectedRoute allowedRoles={['head']}>
                            <HeadEventDashboard />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/events/:eventId/edit" 
                        element={
                          <ProtectedRoute allowedRoles={['head']}>
                            <HeadEditEvent />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/attendance-approval" 
                        element={
                          <ProtectedRoute allowedRoles={['head']}>
                            <HeadAttendanceApproval />
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/reports" 
                        element={
                          <ProtectedRoute allowedRoles={['head']}>
                            <HeadReports />
                          </ProtectedRoute>
                        } 
                      />

                      {/* Fallback */}
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </DashboardLayout>
                </ProtectedRoute>
              } 
            />
          </Routes>
        </AuthProvider>
        </ToastProvider>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
