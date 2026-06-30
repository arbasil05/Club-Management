import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { eventService } from '../../services/eventService.js';
import { attendanceService } from '../../services/attendanceService.js';
import { Card, Badge, Button, Input, Skeleton, EmptyState, ErrorState, Modal } from '../../components/UI.jsx';
import { Calendar, Search, MapPin, Clock, Award, Trash2, Edit, Play, ShieldAlert, CheckCircle, Eye, X } from 'lucide-react';
import { Link } from 'react-router-dom';

const hasEventStarted = (eventDate, startTimeStr) => {
  const eventStart = new Date(eventDate);
  if (!startTimeStr) {
    eventStart.setHours(0, 0, 0, 0);
    return new Date() >= eventStart;
  }

  let hours = 0;
  let minutes = 0;
  const cleanStr = startTimeStr.trim().toUpperCase();
  const isPm = cleanStr.includes('PM');
  const isAm = cleanStr.includes('AM');

  const timePart = cleanStr.replace(/[AP]M/, '').trim();
  const parts = timePart.split(':');

  if (parts.length >= 1) {
    hours = parseInt(parts[0], 10) || 0;
  }
  if (parts.length >= 2) {
    minutes = parseInt(parts[1], 10) || 0;
  }

  if (isPm && hours < 12) {
    hours += 12;
  } else if (isAm && hours === 12) {
    hours = 0;
  }

  eventStart.setHours(hours, minutes, 0, 0);
  return new Date() >= eventStart;
};

const isOtpUnexpired = (otpExpiresAt) => {
  if (!otpExpiresAt) return false;
  return new Date(otpExpiresAt) > new Date();
};

const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const Events = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  // OTP Modal states
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [activeOtp, setActiveOtp] = useState('');
  const [otpEventName, setOtpEventName] = useState('');

  // Fetch events
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['headEvents', { page, search, status }],
    queryFn: () => eventService.getEvents({ page, limit: 10, search, status }),
    enabled: !!user?.club,
  });

  // Mutate delete
  const deleteMutation = useMutation({
    mutationFn: eventService.deleteEvent,
    onSuccess: () => {
      queryClient.invalidateQueries(['headEvents']);
      queryClient.invalidateQueries(['headDashboard']);
    },
  });

  // Mutate start attendance
  const startAttendanceMutation = useMutation({
    mutationFn: attendanceService.startAttendance,
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries(['headEvents']);
      queryClient.invalidateQueries(['headDashboard']);
      setActiveOtp(res.data.otp);
      setOtpModalOpen(true);
      // Find event name in our query cache
      const eventList = response?.data || [];
      const evt = eventList.find(e => e._id === variables);
      setOtpEventName(evt ? evt.event_name : 'Event');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to start attendance session', { title: 'Attendance Error' });
    },
  });

  // Mutate close attendance
  const closeAttendanceMutation = useMutation({
    mutationFn: attendanceService.closeAttendance,
    onSuccess: () => {
      queryClient.invalidateQueries(['headEvents']);
      queryClient.invalidateQueries(['headDashboard']);
      toast.success('Attendance verification session closed successfully.');
    },
  });

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (e) => {
    setStatus(e.target.value);
    setPage(1);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this event? This action is irreversible.')) return;
    try {
      await deleteMutation.mutateAsync(id);
    } catch (err) {
      toast.error(err.message || 'Failed to delete event', { title: 'Delete Failed' });
    }
  };

  const handleViewOtp = (evt) => {
    setActiveOtp(evt.attendance.currentOtp);
    setOtpEventName(evt.event_name);
    setOtpModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <div className="space-y-3">
          <Skeleton variant="card" className="h-28" />
          <Skeleton variant="card" className="h-28" />
          <Skeleton variant="card" className="h-28" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const events = response?.data || [];
  const pagination = response?.pagination || {};

  const selectClass = 'h-9 bg-surface-1 border border-hairline rounded-md text-ink text-sm px-3 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors duration-150 w-full';

  const statusBadgeVariant = (s) => ({ cancelled: 'danger', completed: 'muted', ongoing: 'success' }[s] || 'info');

  return (
    <div className="space-y-5 animate-in fade-in duration-200">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">Events</h1>
          <p className="text-[13px] text-ink-subtle">Schedule, manage, and track attendance</p>
        </div>
        <Link to="/events/create">
          <Button variant="primary" size="sm">Create event</Button>
        </Link>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Input
            placeholder="Search events..."
            value={search}
            onChange={handleSearchChange}
            className="pl-9"
          />
          <Search size={14} className="absolute left-3 top-[11px] text-ink-tertiary pointer-events-none" />
        </div>
        <select
          value={status}
          onChange={handleStatusChange}
          className={`${selectClass} sm:w-40`}
        >
          <option value="">All statuses</option>
          <option value="upcoming">Upcoming</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Event List */}
      {events.length === 0 ? (
        <EmptyState
          title="No events found"
          description="Create a new event or adjust search parameters."
          icon={Calendar}
          actionText="Create event"
          onAction={() => window.location.href = '/events/create'}
        />
      ) : (
        <div className="space-y-2">
          {events.map((evt) => {
            const isAttendanceActive = evt.attendance?.attendanceOpen;
            const isOtpActive = isAttendanceActive && isOtpUnexpired(evt.attendance?.otpExpiresAt);

            return (
              <Card key={evt._id} className="p-4 hover:border-hairline-strong transition-colors" hover>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Link to={`/events/${evt._id}/dashboard`} className="text-[15px] font-semibold font-linear-display text-ink leading-tight hover:text-primary transition-colors">
                        {evt.event_name}
                      </Link>
                      <Badge variant={statusBadgeVariant(evt.computedStatus)}>{evt.computedStatus}</Badge>
                      <Badge variant="muted">{evt.type}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-subtle">
                      <span className="flex items-center gap-1"><Calendar size={11} />{fmtDate(evt.date)}</span>
                      <span className="flex items-center gap-1"><Clock size={11} />{evt.start_time} – {evt.end_time}</span>
                      {evt.venue && <span className="flex items-center gap-1"><MapPin size={11} />{evt.venue}</span>}
                      <span className="flex items-center gap-1 text-primary font-medium font-linear-mono"><Award size={11} />{evt.credits} cr</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-1.5 shrink-0">

                    {evt.computedStatus !== 'cancelled' && evt.computedStatus !== 'completed' && (
                      <>
                        {isAttendanceActive ? (
                          <>
                            {isOtpActive ? (
                              <Button onClick={() => handleViewOtp(evt)} variant="secondary" size="xs">
                                <Eye size={12} /> OTP
                              </Button>
                            ) : (
                              <Button
                                onClick={() => startAttendanceMutation.mutate(evt._id)}
                                loading={startAttendanceMutation.isLoading && startAttendanceMutation.variables === evt._id}
                                variant="primary" size="xs"
                              >
                                <Play size={12} /> Regen
                              </Button>
                            )}
                            <Button
                              onClick={() => closeAttendanceMutation.mutate(evt._id)}
                              loading={closeAttendanceMutation.isLoading && closeAttendanceMutation.variables === evt._id}
                              variant="danger" size="xs"
                            >
                              <X size={12} /> Close
                            </Button>
                          </>
                        ) : (
                          <Button
                            onClick={() => startAttendanceMutation.mutate(evt._id)}
                            loading={startAttendanceMutation.isLoading && startAttendanceMutation.variables === evt._id}
                            variant="primary" size="xs"
                            disabled={evt.computedStatus === 'upcoming'}
                            title={evt.computedStatus === 'upcoming' ? 'Starts after event begins' : ''}
                          >
                            <Play size={12} /> Start
                          </Button>
                        )}
                      </>
                    )}

                    <Link to={`/events/${evt._id}/dashboard`}>
                      <Button variant="secondary" size="xs">Details</Button>
                    </Link>

                    {evt.computedStatus === 'upcoming' && (
                      <>
                        <Link to={`/events/${evt._id}/edit`}>
                          <Button variant="ghost" size="xs"><Edit size={12} /></Button>
                        </Link>
                        <Button
                          onClick={() => handleDelete(evt._id)}
                          loading={deleteMutation.isLoading && deleteMutation.variables === evt._id}
                          variant="ghost" size="xs" className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        >
                          <Trash2 size={12} />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button variant="secondary" size="xs" disabled={page === 1} onClick={() => setPage(prev => prev - 1)}>
            Prev
          </Button>
          <span className="text-[12px] text-ink-tertiary font-linear-mono">
            {page} / {pagination.totalPages}
          </span>
          <Button variant="secondary" size="xs" disabled={page === pagination.totalPages} onClick={() => setPage(prev => prev + 1)}>
            Next
          </Button>
        </div>
      )}

      {/* OTP Modal */}
      <Modal isOpen={otpModalOpen} onClose={() => setOtpModalOpen(false)} title="Attendance OTP">
        <div className="text-center py-4 space-y-4">
          <CheckCircle size={36} className="text-semantic-success mx-auto" />
          <div>
            <h5 className="text-[14px] font-semibold text-ink">OTP session started</h5>
            <p className="text-[13px] text-ink-subtle mt-0.5">Announce this code to <span className="font-medium text-ink">{otpEventName}</span> participants</p>
          </div>

          <div className="bg-surface-2 border border-hairline py-3 px-5 rounded-lg w-fit mx-auto">
            <span className="text-3xl font-bold font-linear-mono tracking-[0.2em] pl-[0.2em] text-primary">{activeOtp}</span>
          </div>

          <p className="text-[11px] text-ink-tertiary font-linear-mono">
            Expires in 5 minutes
          </p>

          <Button onClick={() => setOtpModalOpen(false)} variant="secondary" size="sm" className="mt-2">
            Close
          </Button>
        </div>
      </Modal>

    </div>
  );
};

export default Events;
