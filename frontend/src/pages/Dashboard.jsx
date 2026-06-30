import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext.jsx';
import { dashboardService } from '../services/dashboardService.js';
import {
  Card,
  Badge,
  Skeleton,
  ErrorState,
  EmptyState,
  Button
} from '../components/UI.jsx';
import {
  Award,
  Calendar,
  CheckCircle,
  Users,
  Bell,
  AlertCircle,
  FileText,
  UserCheck,
  TrendingUp,
  Inbox
} from 'lucide-react';
import { Link } from 'react-router-dom';

// Format standard ISO date helper
const formatDate = (isoString) => {
  if (!isoString) return 'TBD';
  const d = new Date(isoString);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

/* ==========================================
   1. STUDENT DASHBOARD
   ========================================== */
const StudentDashboardView = () => {
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['studentDashboard'],
    queryFn: dashboardService.getStudentDashboard,
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton variant="card" className="h-36" />
          <Skeleton variant="card" className="h-36" />
          <Skeleton variant="card" className="h-36" />
        </div>
        <Skeleton variant="card" className="h-48" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const {
    profile = {},
    club = null,
    statistics = {},
    credits = 0,
    attendanceSummary = {},
    upcomingEvents = [],
    recentNotifications = [],
    unreadNotificationCount = 0,
    pendingJoinRequest = null
  } = response?.data || {};

  return (
    <div className="space-y-6 animate-in fade-in duration-200">

      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
          Welcome back, {profile.name}
        </h1>
        <p className="text-[13px] text-ink-subtle">Your club activity summary</p>
      </div>

      {/* Top Cards: Profile, Club, Credits */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* Profile */}
        <Card>
          <span className="text-[11px] font-medium text-primary font-linear-mono mb-2 block">Profile</span>
          <h3 className="text-[15px] font-semibold font-linear-display text-ink leading-tight">{profile.name}</h3>
          <p className="text-[12px] text-ink-tertiary font-linear-mono mt-0.5">{profile.reg_no}</p>
          <div className="mt-2.5 space-y-0.5 text-[12px] text-ink-muted">
            <p><span className="text-ink-subtle">Dept:</span> {profile.department}</p>
            <p><span className="text-ink-subtle">Year:</span> {profile.year}st Year</p>
          </div>
          <Badge variant="muted" className="mt-3">Student</Badge>
        </Card>

        {/* Club */}
        <Card>
          <span className="text-[11px] font-medium text-primary font-linear-mono mb-2 block">Your Club</span>
          {club ? (
            <>
              <h3 className="text-[15px] font-semibold font-linear-display text-ink leading-tight">{club.name}</h3>
              <p className="text-[12px] text-ink-subtle line-clamp-2 mt-1 leading-relaxed">{club.description}</p>
              <div className="mt-2.5 space-y-0.5 text-[12px] text-ink-muted">
                <p><span className="text-ink-subtle">Head:</span> {club.overall_head || 'TBD'}</p>
              </div>
              <div className="flex items-center gap-1.5 mt-3 text-[12px] text-ink-subtle">
                <Users size={12} />
                <span>{club.totalMembers} members</span>
              </div>
            </>
          ) : (
            <div className="py-1">
              <p className="text-[13px] text-ink-subtle mb-3">You haven't joined a club yet.</p>
              {pendingJoinRequest ? (
                <div className="p-2.5 bg-surface-2 border border-hairline rounded-md text-[12px]">
                  <p className="text-ink-subtle">Pending: <span className="font-medium text-ink">{pendingJoinRequest.club?.name}</span></p>
                  <p className="text-[11px] text-ink-tertiary font-linear-mono mt-0.5">Awaiting approval</p>
                </div>
              ) : (
                <Link to="/clubs">
                  <Button variant="secondary" size="sm">Browse clubs</Button>
                </Link>
              )}
            </div>
          )}
        </Card>

        {/* Credits */}
        <Card className="bg-primary/4 border-primary/15">
          <span className="text-[11px] font-medium text-primary font-linear-mono mb-2 block">Credits</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-3xl font-bold font-linear-display text-primary tracking-tight">{credits}</span>
            <span className="text-[11px] font-medium text-primary/70 font-linear-mono">PTS</span>
          </div>
          <p className="text-[12px] text-ink-subtle mt-2.5 leading-relaxed">Awarded after attendance approval.</p>
        </Card>
      </div>

      {/* Middle: Stats + Events + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Left: Stats + Events */}
        <div className="lg:col-span-2 space-y-4">

          {/* Stats */}
          <Card>
            <h4 className="text-[13px] font-medium text-ink-subtle mb-3">Engagement</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-surface-2 border border-hairline rounded-md p-2.5 text-center">
                <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Registered</span>
                <span className="text-lg font-semibold font-linear-display text-ink block mt-0.5">{statistics.registeredEvents}</span>
              </div>
              <div className="bg-surface-2 border border-hairline rounded-md p-2.5 text-center">
                <span className="text-[11px] font-medium text-semantic-success font-linear-mono block">Approved</span>
                <span className="text-lg font-semibold font-linear-display text-semantic-success block mt-0.5">{statistics.approvedAttendanceCount}</span>
              </div>
              <div className="bg-surface-2 border border-hairline rounded-md p-2.5 text-center">
                <span className="text-[11px] font-medium text-amber-400 font-linear-mono block">Pending</span>
                <span className="text-lg font-semibold font-linear-display text-amber-400 block mt-0.5">{statistics.pendingAttendanceCount}</span>
              </div>
              <div className="bg-surface-2 border border-hairline rounded-md p-2.5 text-center">
                <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Rate</span>
                <span className="text-lg font-semibold font-linear-display text-primary block mt-0.5">{statistics.attendancePercentage}%</span>
              </div>
            </div>
          </Card>

          {/* Upcoming Events */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-[13px] font-medium text-ink-subtle">Upcoming events</h4>
              <Link to="/events" className="text-[12px] text-primary hover:text-primary-hover font-medium">View all</Link>
            </div>
            {upcomingEvents.length === 0 ? (
              <EmptyState
                title="No registered events"
                description="You're not registered for any upcoming events."
                icon={Calendar}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-hairline text-[11px] font-medium text-ink-tertiary">
                      <th className="py-2 font-medium">Event</th>
                      <th className="py-2 font-medium">Date</th>
                      <th className="py-2 font-medium">Venue</th>
                      <th className="py-2 font-medium">Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingEvents.map((evt, idx) => (
                      <tr key={idx} className="border-b border-hairline/50 hover:bg-surface-2/30 transition-colors">
                        <td className="py-2.5 font-medium text-ink">{evt.event_name}</td>
                        <td className="py-2.5 text-ink-muted">{formatDate(evt.date)}</td>
                        <td className="py-2.5 text-ink-muted">{evt.venue}</td>
                        <td className="py-2.5">
                          <Badge variant={evt.type === 'slot-limited' ? 'warning' : 'muted'}>
                            {evt.type}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Right: Notifications */}
        <div>
          <Card className="h-full flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-[13px] font-medium text-ink-subtle flex items-center gap-1.5">
                <Bell size={13} className="text-primary" />
                Notifications
              </h4>
              {unreadNotificationCount > 0 && (
                <Badge variant="danger">{unreadNotificationCount} new</Badge>
              )}
            </div>

            <div className="flex-1">
              {recentNotifications.length === 0 ? (
                <EmptyState
                  title="No notifications"
                  description="You'll see club updates here."
                  icon={Bell}
                />
              ) : (
                <div className="space-y-2.5">
                  {recentNotifications.map((notif) => (
                    <div key={notif._id} className="p-2.5 bg-surface-2 border border-hairline rounded-md hover:border-hairline-strong transition-colors">
                      <div className="flex items-start justify-between gap-2 mb-0.5">
                        <h5 className="text-[12px] font-semibold text-ink leading-snug">{notif.title}</h5>
                        <span className="text-[10px] font-linear-mono text-ink-tertiary shrink-0">{formatDate(notif.createdAt)}</span>
                      </div>
                      <p className="text-[12px] text-ink-muted leading-relaxed line-clamp-2">{notif.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Link to="/notifications" className="mt-4 block">
              <Button variant="secondary" size="sm" className="w-full">
                View all
              </Button>
            </Link>
          </Card>
        </div>

      </div>

    </div>
  );
};

/* ==========================================
   2. HEAD DASHBOARD
   ========================================== */
const HeadDashboardView = () => {
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['headDashboard'],
    queryFn: dashboardService.getHeadDashboard,
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Skeleton variant="card" className="h-24" />
          <Skeleton variant="card" className="h-24" />
          <Skeleton variant="card" className="h-24" />
          <Skeleton variant="card" className="h-24" />
        </div>
        <Skeleton variant="card" className="h-48" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const {
    club = {},
    statistics = {},
    upcomingEvents = [],
    pendingJoinRequests = [],
    pendingAttendance = [],
    recentNotifications = []
  } = response?.data || {};

  return (
    <div className="space-y-6 animate-in fade-in duration-200">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
            {club.name}
          </h1>
          <p className="text-[13px] text-ink-subtle">{club.description}</p>
        </div>
        <Link to="/events">
          <Button variant="primary" size="sm">Create event</Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="text-center py-4">
          <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Members</span>
          <span className="text-2xl font-bold font-linear-display text-primary block mt-1">{statistics.members}</span>
        </Card>
        <Card className="text-center py-4">
          <span className="text-[11px] font-medium text-amber-400 font-linear-mono block">Pending requests</span>
          <span className="text-2xl font-bold font-linear-display text-amber-400 block mt-1">{statistics.pendingJoinRequests}</span>
        </Card>
        <Card className="text-center py-4">
          <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Pending attendance</span>
          <span className="text-2xl font-bold font-linear-display text-ink block mt-1">{statistics.pendingAttendance}</span>
        </Card>
        <Card className="text-center py-4">
          <span className="text-[11px] font-medium text-semantic-success font-linear-mono block">Credits distributed</span>
          <span className="text-2xl font-bold font-linear-display text-semantic-success block mt-1">{statistics.creditsDistributed}</span>
        </Card>
      </div>

      {/* Events + Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Upcoming Events */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[13px] font-medium text-ink-subtle">Upcoming events</h4>
            <Link to="/events" className="text-[12px] text-primary hover:text-primary-hover font-medium">Manage</Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <EmptyState
              title="No upcoming events"
              description="Create a new event to get started."
              icon={Calendar}
            />
          ) : (
            <div className="space-y-2">
              {upcomingEvents.map((evt, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 bg-surface-2 border border-hairline rounded-md hover:border-hairline-strong transition-colors">
                  <div>
                    <h5 className="text-[13px] font-medium text-ink leading-snug">{evt.event_name}</h5>
                    <div className="flex items-center gap-2 text-[11px] text-ink-tertiary mt-0.5 font-linear-mono">
                      <span>{formatDate(evt.date)}</span>
                      <span className="text-hairline-strong">·</span>
                      <span>{evt.venue}</span>
                    </div>
                  </div>
                  <Badge variant="info">{evt.registeredStudents} reg.</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Pending Join Requests */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[13px] font-medium text-ink-subtle">Pending requests</h4>
            <Link to="/join-requests" className="text-[12px] text-primary hover:text-primary-hover font-medium">View all</Link>
          </div>
          {pendingJoinRequests.length === 0 ? (
            <EmptyState
              title="No pending requests"
              description="No students are waiting to join."
              icon={UserCheck}
            />
          ) : (
            <div className="space-y-2">
              {pendingJoinRequests.map((req) => (
                <div key={req._id} className="flex items-center justify-between p-2.5 bg-surface-2 border border-hairline rounded-md hover:border-hairline-strong transition-colors">
                  <div>
                    <h5 className="text-[13px] font-medium text-ink leading-snug">{req.studentName}</h5>
                    <div className="flex items-center gap-2 text-[11px] text-ink-tertiary mt-0.5">
                      <span>{req.department}</span>
                      <span className="text-hairline-strong">·</span>
                      <span>Year {req.year}</span>
                    </div>
                  </div>
                  <Link to="/join-requests">
                    <Button variant="ghost" size="xs">Review</Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Attendance + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Pending Attendance */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[13px] font-medium text-ink-subtle">Awaiting approval</h4>
            <Link to="/attendance-approval" className="text-[12px] text-primary hover:text-primary-hover font-medium">Manage</Link>
          </div>
          {pendingAttendance.length === 0 ? (
            <EmptyState
              title="All reviewed"
              description="No attendance requests awaiting review."
              icon={CheckCircle}
            />
          ) : (
            <div className="space-y-2">
              {pendingAttendance.map((pa) => (
                <div key={pa._id} className="flex items-center justify-between p-2.5 bg-surface-2 border border-hairline rounded-md hover:border-hairline-strong transition-colors">
                  <div>
                    <h5 className="text-[13px] font-medium text-ink leading-snug">{pa.studentName}</h5>
                    <p className="text-[11px] text-ink-tertiary mt-0.5">Event: <span className="text-ink-muted">{pa.eventName}</span></p>
                  </div>
                  <Link to="/attendance-approval">
                    <Button variant="ghost" size="xs">Approve</Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Notifications */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[13px] font-medium text-ink-subtle">Notifications</h4>
            <Link to="/notifications" className="text-[12px] text-primary hover:text-primary-hover font-medium">Compose</Link>
          </div>
          {recentNotifications.length === 0 ? (
            <EmptyState
              title="No notifications"
              description="Notifications you send will appear here."
              icon={Bell}
            />
          ) : (
            <div className="space-y-2.5">
              {recentNotifications.map((notif) => (
                <div key={notif._id} className="p-2.5 bg-surface-2 border border-hairline rounded-md hover:border-hairline-strong transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-0.5">
                    <h5 className="text-[12px] font-semibold text-ink leading-snug">{notif.title}</h5>
                    <span className="text-[10px] font-linear-mono text-ink-tertiary shrink-0">{formatDate(notif.createdAt)}</span>
                  </div>
                  <p className="text-[12px] text-ink-muted leading-relaxed line-clamp-2">{notif.message}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

    </div>
  );
};

/* ==========================================
   3. ROUTE COMPONENT CONTAINER
   ========================================== */
const Dashboard = () => {
  const { user } = useAuth();

  if (user?.role === 'head') {
    return <HeadDashboardView />;
  }
  return <StudentDashboardView />;
};

export default Dashboard;
