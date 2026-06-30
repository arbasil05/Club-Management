import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../contexts/ToastContext.jsx';
import { eventService } from '../../services/eventService.js';
import { attendanceService } from '../../services/attendanceService.js';
import { Card, Badge, Button, Skeleton, EmptyState, ErrorState } from '../../components/UI.jsx';
import { CheckSquare, Check, X } from 'lucide-react';

const AttendanceApproval = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [selectedEventId, setSelectedEventId] = useState('');
  const [page, setPage] = useState(1);

  // 1. Fetch events list to populate selector
  const { data: eventsResponse, isLoading: eventsLoading } = useQuery({
    queryKey: ['headEventsForAttendance'],
    queryFn: () => eventService.getEvents({ page: 1, limit: 100 }),
  });

  const events = eventsResponse?.data || [];

  useEffect(() => {
    if (events.length > 0 && !selectedEventId) {
      setSelectedEventId(events[0]._id);
    }
  }, [events, selectedEventId]);

  // 2. Fetch pending requests for the selected event
  const { data: pendingResponse, isLoading: pendingLoading, error: pendingError, refetch } = useQuery({
    queryKey: ['pendingAttendance', selectedEventId, page],
    queryFn: () => attendanceService.getPendingAttendance(selectedEventId, { page, limit: 10 }),
    enabled: !!selectedEventId,
    keepPreviousData: true,
  });

  const approveMutation = useMutation({
    mutationFn: attendanceService.approveAttendance,
    onSuccess: () => {
      queryClient.invalidateQueries(['pendingAttendance', selectedEventId]);
      queryClient.invalidateQueries(['headDashboard']);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: attendanceService.rejectAttendance,
    onSuccess: () => {
      queryClient.invalidateQueries(['pendingAttendance', selectedEventId]);
      queryClient.invalidateQueries(['headDashboard']);
    },
  });

  const handleApprove = async (id) => {
    try {
      await approveMutation.mutateAsync(id);
    } catch (err) {
      toast.error(err.message || 'Failed to approve attendance', { title: 'Approval Failed' });
    }
  };

  const handleReject = async (id) => {
    try {
      await rejectMutation.mutateAsync(id);
    } catch (err) {
      toast.error(err.message || 'Failed to reject attendance', { title: 'Rejection Failed' });
    }
  };

  const handleEventChange = (e) => {
    setSelectedEventId(e.target.value);
    setPage(1);
  };

  if (eventsLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <Skeleton variant="card" className="h-32" />
      </div>
    );
  }

  const selectedEvent = events.find(e => e._id === selectedEventId);
  const requests = pendingResponse?.data || [];
  const pagination = pendingResponse?.pagination || {};

  const selectClass = 'h-9 bg-surface-1 border border-hairline rounded-md text-ink text-sm px-3 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors duration-150 w-full';

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
            Attendance Verification
          </h1>
          <p className="text-[13px] text-ink-subtle">Review student OTP submissions and distribute activity credits</p>
        </div>
      </div>

      {/* Select Event Row */}
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5 flex-1 max-w-md">
          <label className="text-[13px] font-medium text-ink-subtle">Select Event Session</label>
          <select
            value={selectedEventId}
            onChange={handleEventChange}
            className={selectClass}
          >
            {events.length === 0 ? (
              <option value="">No events available</option>
            ) : (
              events.map(e => (
                <option key={e._id} value={e._id}>{e.event_name}</option>
              ))
            )}
          </select>
        </div>
        
        {selectedEvent && (
          <div className="text-[12px] text-ink-muted border-t sm:border-t-0 sm:border-l border-hairline pt-3 sm:pt-0 sm:pl-6 space-y-1 shrink-0">
            <p><span className="text-ink-subtle">Date:</span> {new Date(selectedEvent.date).toLocaleDateString()}</p>
            <p><span className="text-ink-subtle">Venue:</span> {selectedEvent.venue}</p>
            <p><span className="text-ink-subtle">Credits:</span> <span className="text-primary font-semibold">{selectedEvent.credits} PTS</span></p>
          </div>
        )}
      </Card>

      {/* Verification Listing */}
      {!selectedEventId ? (
        <EmptyState
          title="Create an event first"
          description="Create and open attendance for an event session to approve requests."
          icon={CheckSquare}
        />
      ) : pendingLoading ? (
        <div className="space-y-3">
          <Skeleton variant="card" className="h-24" />
          <Skeleton variant="card" className="h-24" />
        </div>
      ) : pendingError ? (
        <ErrorState message={pendingError.message} onRetry={refetch} />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No pending verifications"
          description="All submissions for this event have been reviewed or no students submitted OTPs yet."
          icon={CheckSquare}
        />
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <Card key={req._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4" hover>
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-[15px] font-semibold font-linear-display text-ink leading-tight">{req.student?.name || 'Unknown Student'}</h4>
                  <Badge variant="muted">{req.student?.reg_no}</Badge>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-ink-tertiary font-linear-mono">
                  <span>Dept: {req.student?.department}</span>
                  <span className="text-hairline-strong">·</span>
                  <span>Year: {req.student?.year}</span>
                  <span className="text-hairline-strong">·</span>
                  <span>Submitted: {new Date(req.otpSubmittedAt || req.createdAt).toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 sm:w-auto w-full">
                <Button
                  onClick={() => handleReject(req._id)}
                  loading={rejectMutation.isPending && rejectMutation.variables === req._id}
                  variant="danger"
                  size="xs"
                  className="flex-1 sm:flex-none"
                >
                  <X size={12} className="mr-1" />
                  Reject
                </Button>
                <Button
                  onClick={() => handleApprove(req._id)}
                  loading={approveMutation.isPending && approveMutation.variables === req._id}
                  size="xs"
                  className="flex-1 sm:flex-none"
                >
                  <Check size={12} className="mr-1" />
                  Approve
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button 
            variant="secondary" 
            size="xs" 
            disabled={page === 1}
            onClick={() => setPage(prev => prev - 1)}
          >
            Prev
          </Button>
          <span className="text-[12px] text-ink-tertiary font-linear-mono">
            {page} / {pagination.totalPages}
          </span>
          <Button 
            variant="secondary" 
            size="xs" 
            disabled={page === pagination.totalPages}
            onClick={() => setPage(prev => prev + 1)}
          >
            Next
          </Button>
        </div>
      )}

    </div>
  );
};

export default AttendanceApproval;
