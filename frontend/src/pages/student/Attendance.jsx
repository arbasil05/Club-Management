import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '../../services/dashboardService.js';
import { eventService } from '../../services/eventService.js';
import { attendanceService } from '../../services/attendanceService.js';
import { Card, Badge, Button, Skeleton, EmptyState, ErrorState } from '../../components/UI.jsx';
import { CheckSquare, ArrowRight, ShieldCheck, Clock, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const Attendance = () => {
  // Fetch dashboard stats for attendance summary
  const { data: dashResponse, isLoading: statsLoading, error: statsError } = useQuery({
    queryKey: ['studentDashboard'],
    queryFn: dashboardService.getStudentDashboard,
  });

  // Fetch registered events to link to OTP verification
  const { data: regResponse, isLoading: regLoading } = useQuery({
    queryKey: ['myRegistrations'],
    queryFn: () => eventService.getMyRegistrations({ page: 1, limit: 50 }),
  });

  // Fetch submitted attendance history records
  const { data: historyResponse, isLoading: historyLoading } = useQuery({
    queryKey: ['myAttendanceRecords'],
    queryFn: () => attendanceService.getMyAttendanceRecords({ page: 1, limit: 50 }),
  });

  if (statsLoading || regLoading || historyLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton variant="card" className="h-24" />
          <Skeleton variant="card" className="h-24" />
          <Skeleton variant="card" className="h-24" />
        </div>
        <Skeleton variant="card" className="h-48" />
      </div>
    );
  }

  if (statsError) {
    return <ErrorState message={statsError.message} />;
  }

  const { attendanceSummary = {} } = dashResponse?.data || {};
  const registrations = regResponse?.data || [];
  const historyRecords = historyResponse?.data || [];

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
          Attendance Hub
        </h1>
        <p className="text-[13px] text-ink-subtle">Review your verification requests and submit OTPs</p>
      </div>

      {/* Grid: Stats summaries */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="flex items-center gap-3.5 p-4">
          <div className="w-9 h-9 rounded-full bg-semantic-success/10 flex items-center justify-center text-semantic-success shrink-0">
            <ShieldCheck size={16} />
          </div>
          <div>
            <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Approved</span>
            <span className="text-xl font-bold font-linear-display text-ink block mt-0.5">{attendanceSummary.approved || 0}</span>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5 p-4">
          <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0">
            <Clock size={16} />
          </div>
          <div>
            <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Pending</span>
            <span className="text-xl font-bold font-linear-display text-ink block mt-0.5">{attendanceSummary.pending || 0}</span>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5 p-4">
          <div className="w-9 h-9 rounded-full bg-red-500/10 flex items-center justify-center text-red-400 shrink-0">
            <XCircle size={16} />
          </div>
          <div>
            <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Rejected</span>
            <span className="text-xl font-bold font-linear-display text-ink block mt-0.5">{attendanceSummary.rejected || 0}</span>
          </div>
        </Card>
      </div>

      {/* Actions and listings */}
      <Card className="p-4 space-y-4">
        <h3 className="text-[13px] font-medium text-ink-subtle border-b border-hairline pb-2">
          Your registered events
        </h3>

        {registrations.length === 0 ? (
          <EmptyState 
            title="No registrations found" 
            description="Register for upcoming club events to submit attendance verification."
            icon={CheckSquare}
          />
        ) : (
          <div className="space-y-3">
            <p className="text-[12px] text-ink-subtle leading-relaxed">
              Click on details below to submit the 6-digit OTP code announced by the club head.
            </p>
            
            <div className="divide-y divide-hairline">
              {registrations.map((reg) => {
                const evt = reg.event || {};
                return (
                  <div key={reg._id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                    <div>
                      <h4 className="text-[13px] font-semibold text-ink leading-snug">{evt.event_name}</h4>
                      <p className="text-[11px] text-ink-tertiary mt-0.5">
                        Date: {new Date(evt.date).toLocaleDateString()} • Venue: {evt.venue}
                      </p>
                    </div>

                    <Link to={`/events/${evt._id}`}>
                      <Button variant="secondary" size="xs">
                        View Event Page
                        <ArrowRight size={12} className="ml-1" />
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {/* Attendance History */}
      <Card className="p-4 space-y-4">
        <h3 className="text-[13px] font-medium text-ink-subtle border-b border-hairline pb-2">
          Your verification history
        </h3>

        {historyRecords.length === 0 ? (
          <EmptyState 
            title="No submissions found" 
            description="You haven't submitted attendance for any event yet."
            icon={CheckSquare}
          />
        ) : (
          <div className="divide-y divide-hairline">
            {historyRecords.map((record) => {
              const evt = record.event || {};
              const clubName = evt.club?.name || '';
              
              const badgeColors = {
                pending: 'warning',
                approved: 'success',
                rejected: 'danger'
              };

              return (
                <div key={record._id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                  <div className="space-y-0.5">
                    <h4 className="text-[13px] font-semibold text-ink leading-snug">{evt.event_name}</h4>
                    <p className="text-[11px] text-ink-tertiary">
                      Club: {clubName} • Submitted: {new Date(record.otpSubmittedAt || record.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Badge variant={badgeColors[record.status] || 'muted'}>
                      {record.status === 'pending' ? 'Pending Approval' : record.status === 'approved' ? 'Approved' : 'Rejected'}
                    </Badge>
                    <Link to={`/events/${evt._id}`}>
                      <Button variant="secondary" size="xs">
                        View Event
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

    </div>
  );
};

export default Attendance;
