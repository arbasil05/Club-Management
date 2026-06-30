import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '../../services/dashboardService.js';
import { Card, Badge, Skeleton, ErrorState } from '../../components/UI.jsx';
import { BarChart3, Award, Users, Calendar, Bell } from 'lucide-react';

const Reports = () => {
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['headDashboard'],
    queryFn: dashboardService.getHeadDashboard,
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <Skeleton variant="card" className="h-64" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const { club = {}, statistics = {} } = response?.data || {};

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
            Performance Reports
          </h1>
          <p className="text-[13px] text-ink-subtle">Review detailed statistics and performance summary logs for your organization</p>
        </div>
      </div>

      {/* Grid: Stats breakdown */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="space-y-1.5 p-4">
          <Calendar size={16} className="text-primary" />
          <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Events Conducted</span>
          <span className="text-2xl font-bold font-linear-display text-ink block">{statistics.eventsConducted}</span>
        </Card>

        <Card className="space-y-1.5 p-4">
          <Users size={16} className="text-primary" />
          <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Club Members</span>
          <span className="text-2xl font-bold font-linear-display text-ink block">{statistics.members}</span>
        </Card>

        <Card className="space-y-1.5 p-4">
          <Award size={16} className="text-semantic-success" />
          <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Credits Distributed</span>
          <span className="text-2xl font-bold font-linear-display text-semantic-success block">{statistics.creditsDistributed} PTS</span>
        </Card>

        <Card className="space-y-1.5 p-4">
          <Bell size={16} className="text-primary" />
          <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Announcements</span>
          <span className="text-2xl font-bold font-linear-display text-ink block">{statistics.notificationsSent}</span>
        </Card>
      </div>

      {/* Narrative Card */}
      <Card className="p-4 space-y-4">
        <h3 className="text-[13px] font-medium text-ink-subtle border-b border-hairline pb-2 flex items-center gap-1.5">
          <BarChart3 size={14} className="text-primary" />
          Executive summary
        </h3>

        <div className="text-[13px] text-ink-muted leading-relaxed space-y-2.5">
          <p>
            Your organization, <span className="font-semibold text-ink">{club.name}</span>, has successfully conducted <span className="font-semibold text-ink">{statistics.eventsConducted}</span> events. Through these sessions, a total of <span className="font-semibold text-ink">{statistics.creditsDistributed}</span> credit points have been distributed to verify student active engagement.
          </p>
          <p>
            With <span className="font-semibold text-ink">{statistics.members}</span> registered student members and <span className="font-semibold text-ink">{statistics.pendingJoinRequests}</span> pending applications, the club maintains a high level of academic community interest. Active upcoming events list stands at <span className="font-semibold text-primary">{statistics.upcomingEvents} sessions</span>.
          </p>
        </div>
      </Card>

    </div>
  );
};

export default Reports;
