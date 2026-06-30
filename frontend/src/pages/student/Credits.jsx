import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '../../services/dashboardService.js';
import { Card, Badge, Skeleton, ErrorState } from '../../components/UI.jsx';
import { ShieldCheck } from 'lucide-react';

const Credits = () => {
  const { data: dashResponse, isLoading, error, refetch } = useQuery({
    queryKey: ['studentDashboard'],
    queryFn: dashboardService.getStudentDashboard,
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <Skeleton variant="card" className="h-48" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const { credits = 0, statistics = {} } = dashResponse?.data || {};

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
          Activity Credits
        </h1>
        <p className="text-[13px] text-ink-subtle">Review your accumulated performance score and verified participation</p>
      </div>

      {/* Credit Summary Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        <Card className="md:col-span-2 flex flex-col justify-between bg-primary/4 border-primary/15 p-5">
          <div className="space-y-2">
            <span className="text-[11px] font-medium text-primary font-linear-mono block">Total Points Accumulated</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-bold font-linear-display text-primary tracking-tight">{credits}</span>
              <span className="text-[11px] font-medium text-primary/70 font-linear-mono">PTS</span>
            </div>
            <p className="text-[13px] text-ink-muted leading-relaxed max-w-lg mt-3">
              Credits are earned by successfully attending club events. Once a club head approves your OTP attendance request, points are automatically transferred.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-primary/70 font-medium font-linear-mono mt-5">
            <ShieldCheck size={14} />
            <span>ACCUMULATED RECORD VERIFIED</span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-5">
          <div className="space-y-3">
            <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Participation Stats</span>
            
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between border-b border-hairline/80 pb-2 text-[13px]">
                <span className="text-ink-subtle">Approved Events:</span>
                <span className="font-semibold text-ink">{statistics.approvedAttendanceCount}</span>
              </div>
              <div className="flex items-center justify-between border-b border-hairline/80 pb-2 text-[13px]">
                <span className="text-ink-subtle">Registered Events:</span>
                <span className="font-semibold text-ink">{statistics.registeredEvents}</span>
              </div>
              <div className="flex items-center justify-between pb-1 text-[13px]">
                <span className="text-ink-subtle">Avg. Attendance:</span>
                <span className="font-semibold text-primary">{statistics.attendancePercentage}%</span>
              </div>
            </div>
          </div>
          
          <Badge variant="muted" className="w-fit mt-4">Active student status</Badge>
        </Card>

      </div>

    </div>
  );
};

export default Credits;
