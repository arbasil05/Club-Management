import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../contexts/ToastContext.jsx';
import { eventService } from '../../services/eventService.js';
import { attendanceService } from '../../services/attendanceService.js';
import { Card, Badge, Button, Input, Skeleton, ErrorState, Modal } from '../../components/UI.jsx';
import { Calendar, Clock, MapPin, Award, ArrowLeft, ShieldCheck, Ticket } from 'lucide-react';

const EventDetails = () => {
  const { id: eventId } = useParams();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);

  // Fetch student event view
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['eventDetails', eventId],
    queryFn: () => eventService.getEventById(eventId),
  });

  // Fetch my registrations to proactively check conflicts
  const { data: myRegsResponse } = useQuery({
    queryKey: ['myRegistrations'],
    queryFn: () => eventService.getMyRegistrations({ page: 1, limit: 100 }),
  });
  const myRegistrations = myRegsResponse?.data || [];

  const parseTimeToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const cleanStr = timeStr.trim().toUpperCase();
    const match12 = cleanStr.match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/);
    if (match12) {
      let hours = parseInt(match12[1], 10);
      const minutes = parseInt(match12[2], 10);
      const period = match12[3];
      if (period === 'PM' && hours < 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      return hours * 60 + minutes;
    }
    const match24 = cleanStr.match(/^(\d{1,2}):(\d{2})$/);
    if (match24) {
      const hours = parseInt(match24[1], 10);
      const minutes = parseInt(match24[2], 10);
      return hours * 60 + minutes;
    }
    return 0;
  };

  const findConflictingRegistration = (evt) => {
    if (!evt || evt.isRegistered || evt.computedStatus === 'completed' || evt.computedStatus === 'cancelled') {
      return null;
    }

    const newStart = parseTimeToMinutes(evt.start_time);
    const newEnd = parseTimeToMinutes(evt.end_time);
    const newDateStr = new Date(evt.date).toDateString();

    for (const reg of myRegistrations) {
      const registeredEvent = reg.event;
      if (!registeredEvent || registeredEvent._id === evt._id) continue;

      if (registeredEvent.computedStatus === 'completed' || registeredEvent.computedStatus === 'cancelled' || registeredEvent.status === 'cancelled') {
        continue;
      }

      if (newDateStr !== new Date(registeredEvent.date).toDateString()) {
        continue;
      }

      const existingStart = parseTimeToMinutes(registeredEvent.start_time);
      const existingEnd = parseTimeToMinutes(registeredEvent.end_time);

      if (newStart < existingEnd && newEnd > existingStart) {
        return registeredEvent;
      }
    }
    return null;
  };

  // Mutate registrations
  const registerMutation = useMutation({
    mutationFn: () => eventService.registerForEvent(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries(['eventDetails', eventId]);
      queryClient.invalidateQueries(['studentDashboard']);
      queryClient.invalidateQueries(['myRegistrations']);
      queryClient.invalidateQueries(['events']);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => eventService.cancelRegistration(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries(['eventDetails', eventId]);
      queryClient.invalidateQueries(['studentDashboard']);
      queryClient.invalidateQueries(['myRegistrations']);
      queryClient.invalidateQueries(['events']);
    },
  });

  // Mutate OTP submission
  const submitOtpMutation = useMutation({
    mutationFn: (otpCode) => attendanceService.submitOtp(eventId, otpCode),
    onSuccess: () => {
      setAttendanceModalOpen(false);
      queryClient.invalidateQueries(['eventDetails', eventId]);
      queryClient.invalidateQueries(['studentDashboard']);
      queryClient.invalidateQueries(['myRegistrations']);
      queryClient.invalidateQueries(['myAttendanceRecords']);
      queryClient.invalidateQueries(['events']);
      setShowSuccessModal(true);
      setOtp('');
      setOtpError('');
    },
    onError: (err) => {
      setOtpError(err.message || 'Verification failed. Invalid or expired OTP.');
    },
  });

  const handleRegister = async () => {
    try {
      await registerMutation.mutateAsync();
    } catch (err) {
      if (err.status === 409 && err.data?.data?.conflictingEvent) {
        const conflict = err.data.data.conflictingEvent;
        toast.error(`You are already registered for "${conflict.name}" from ${conflict.startTime} to ${conflict.endTime}. Please cancel that registration before registering for this event.`, { title: 'Time Conflict' });
      } else {
        toast.error(err.message || 'Failed to register', { title: 'Registration Failed' });
      }
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your registration for this event?')) return;
    try {
      await cancelMutation.mutateAsync();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel registration', { title: 'Cancellation Failed' });
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      setOtpError('Please enter a 6-digit code');
      return;
    }
    submitOtpMutation.mutate(otp.trim());
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="line" className="w-1/4 h-8" />
        <Skeleton variant="card" className="h-64" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const {
    event = {},
    isRegistered = false,
    registrationStatus = null,
    attendanceStatus = 'not_registered',
    registeredCount = 0,
    isFull = false,
  } = response?.data || {};

  const conflict = findConflictingRegistration(event);

  const formattedDate = new Date(event.date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const attendanceStatusLabels = {
    not_registered: { text: 'Not Registered', variant: 'muted' },
    registered: { text: 'Registered', variant: 'info' },
    otp_submitted: { text: 'OTP Submitted (Awaiting Approval)', variant: 'warning' },
    pending: { text: 'Awaiting Head Approval', variant: 'warning' },
    approved: { text: 'Attendance Approved', variant: 'success' },
    rejected: { text: 'Attendance Rejected', variant: 'danger' },
  };

  const statusMeta = attendanceStatusLabels[attendanceStatus] || { text: attendanceStatus, variant: 'info' };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Back button */}
      <div>
        <Link to="/events" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-subtle hover:text-ink transition-colors">
          <ArrowLeft size={14} />
          Back to events
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Left Side: Event Details */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="space-y-5">
            
            {/* Header */}
            <div className="border-b border-hairline pb-3">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <h1 className="text-2xl font-semibold tracking-tight font-linear-display leading-tight text-ink">
                  {event.event_name}
                </h1>
                <Badge variant={statusMeta.variant}>{statusMeta.text}</Badge>
              </div>
              <p className="text-[13px] text-ink-subtle">
                Organized by <span className="font-semibold text-ink">{event.club?.name}</span>
              </p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <h3 className="text-[13px] font-medium text-ink-subtle">About the event</h3>
              <p className="text-[13px] text-ink-muted leading-relaxed whitespace-pre-line">
                {event.description || 'No description provided.'}
              </p>
            </div>

            {/* Specifications */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-hairline pt-4">
              <div className="space-y-3">
                <div className="flex items-start gap-2 text-[13px] text-ink">
                  <Calendar size={14} className="text-ink-tertiary mt-0.5" />
                  <div>
                    <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block leading-none mb-1">Event Date</span>
                    <span className="font-medium">{formattedDate}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[13px] text-ink">
                  <Clock size={14} className="text-ink-tertiary mt-0.5" />
                  <div>
                    <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block leading-none mb-1">Session Time</span>
                    <span className="font-medium">{event.start_time || 'TBD'} – {event.end_time || 'TBD'}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-2 text-[13px] text-ink">
                  <MapPin size={14} className="text-ink-tertiary mt-0.5" />
                  <div>
                    <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block leading-none mb-1">Venue</span>
                    <span className="font-medium">{event.venue || 'TBD'}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[13px] text-ink">
                  <Award size={14} className="text-primary mt-0.5" />
                  <div>
                    <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block leading-none mb-1">Credits Awarded</span>
                    <span className="font-medium text-primary">{event.credits} Credits</span>
                  </div>
                </div>
              </div>
            </div>

          </Card>
        </div>

        {/* Right Side: Actions */}
        <div className="space-y-4">
          
          {/* Card 1: Registration Status */}
          <Card className="space-y-4">
            <h4 className="text-[13px] font-medium text-ink-subtle border-b border-hairline pb-2">
              Registration
            </h4>

            {event.computedStatus === 'cancelled' ? (
              <div className="p-3 bg-red-500/5 border border-red-500/15 rounded-md text-center">
                <p className="text-[12px] text-red-400 font-semibold uppercase tracking-wider">This event has been cancelled</p>
              </div>
            ) : event.computedStatus === 'completed' ? (
              <div className="p-3 bg-surface-2 border border-hairline rounded-md text-center">
                <p className="text-[12px] text-ink-subtle font-semibold uppercase tracking-wider">Event completed</p>
              </div>
            ) : (
              <div className="space-y-3">
                {attendanceStatus === 'not_registered' ? (
                  isFull ? (
                    <div className="space-y-3">
                      <div className="p-2.5 bg-red-500/5 border border-red-500/15 rounded-md text-center">
                        <p className="text-[12px] text-red-400 font-semibold uppercase tracking-wider">Event full</p>
                      </div>
                      <Button disabled size="sm" className="w-full">
                        Register
                      </Button>
                    </div>
                  ) : event.computedStatus !== 'upcoming' ? (
                    <div className="space-y-3">
                      <div className="p-2.5 bg-surface-2 border border-hairline rounded-md text-center">
                        <p className="text-[12px] text-ink-subtle font-semibold uppercase tracking-wider">Registration closed</p>
                      </div>
                      <Button disabled size="sm" className="w-full">
                        Register
                      </Button>
                    </div>
                  ) : conflict ? (
                    <div className="space-y-3">
                      <p className="text-[12px] text-ink-subtle leading-relaxed">
                        You have a schedule conflict with this event.
                      </p>
                      <div title={`Conflicts with:\n${conflict.event_name}\n${conflict.start_time} – ${conflict.end_time}`}>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full"
                          disabled
                        >
                          Time conflict
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-[12px] text-ink-subtle leading-relaxed">
                        Seats are limited. Register now to secure your slot.
                      </p>
                      <Button
                        onClick={handleRegister}
                        loading={registerMutation.isPending}
                        size="sm"
                        className="w-full"
                      >
                        Register
                      </Button>
                    </div>
                  )
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 p-2.5 bg-semantic-success/5 border border-semantic-success/15 rounded-md text-semantic-success">
                      <Ticket size={14} />
                      <span className="text-[12px] font-semibold uppercase tracking-wider">✓ Registered</span>
                    </div>
                    {attendanceStatus === 'registered' && event.computedStatus === 'upcoming' && (
                      <Button
                        onClick={handleCancel}
                        loading={cancelMutation.isPending}
                        variant="danger"
                        size="sm"
                        className="w-full"
                      >
                        Cancel registration
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Card 2: Attendance Verification */}
          <Card className="space-y-4">
            <h4 className="text-[13px] font-medium text-ink-subtle border-b border-hairline pb-2">
              Attendance
            </h4>

            {event.computedStatus === 'cancelled' ? (
              <p className="text-[12px] text-ink-subtle leading-relaxed">
                This event has been cancelled.
              </p>
            ) : event.computedStatus === 'completed' && attendanceStatus !== 'approved' && attendanceStatus !== 'rejected' && attendanceStatus !== 'otp_submitted' && attendanceStatus !== 'pending' ? (
              <div className="p-3 bg-surface-2 border border-hairline rounded-md text-center space-y-0.5">
                <p className="text-[12px] text-ink-subtle font-bold uppercase tracking-wider">Event Completed</p>
                <p className="text-[11px] text-ink-tertiary">Attendance window is closed.</p>
              </div>
            ) : attendanceStatus === 'not_registered' ? (
              <p className="text-[12px] text-ink-subtle leading-relaxed">
                Register for this event first to mark attendance.
              </p>
            ) : attendanceStatus === 'registered' ? (
              event.computedStatus === 'upcoming' ? (
                <p className="text-[12px] text-ink-subtle leading-relaxed">
                  Attendance will open when the session starts.
                </p>
              ) : !event.attendance?.attendanceOpen ? (
                <p className="text-[12px] text-ink-subtle leading-relaxed">
                  Waiting for the club head to open attendance.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-[12px] text-ink-subtle leading-relaxed">
                    Attendance is currently open. Enter the code from your club head.
                  </p>
                  <Button
                    onClick={() => {
                      setOtp('');
                      setOtpError('');
                      setAttendanceModalOpen(true);
                    }}
                    variant="primary"
                    size="sm"
                    className="w-full"
                  >
                    Mark attendance
                  </Button>
                </div>
              )
            ) : attendanceStatus === 'otp_submitted' || attendanceStatus === 'pending' ? (
              <div className="p-3 bg-amber-500/5 border border-amber-500/15 rounded-md text-center space-y-0.5">
                <p className="text-[12px] text-amber-400 font-bold uppercase tracking-wider font-linear-mono">Pending Approval</p>
                <p className="text-[11px] text-ink-subtle leading-relaxed">Awaiting head review.</p>
              </div>
            ) : attendanceStatus === 'approved' ? (
              <div className="p-3 bg-semantic-success/5 border border-semantic-success/15 rounded-md text-center space-y-0.5">
                <p className="text-[12px] text-semantic-success font-bold uppercase tracking-wider font-linear-mono">✓ Approved</p>
                <p className="text-[12px] text-ink-subtle leading-relaxed font-semibold">Credits earned: {event.credits || 0}</p>
              </div>
            ) : attendanceStatus === 'rejected' ? (
              <div className="p-3 bg-red-500/5 border border-red-500/15 rounded-md text-center space-y-0.5">
                <p className="text-[12px] text-red-400 font-bold uppercase tracking-wider font-linear-mono">Rejected</p>
                <p className="text-[11px] text-ink-subtle leading-relaxed">Submission rejected by head.</p>
              </div>
            ) : null}
          </Card>

        </div>

      </div>

      {/* Attendance Modal */}
      <Modal
        isOpen={attendanceModalOpen}
        onClose={() => setAttendanceModalOpen(false)}
        title="Mark attendance"
      >
        <form onSubmit={handleOtpSubmit} className="space-y-4 py-1">
          <div>
            <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Event Name</span>
            <span className="text-[13px] font-semibold text-ink">{event.event_name}</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-ink-subtle">Enter OTP Code</label>
            <Input
              type="text"
              pattern="[0-9]*"
              inputMode="numeric"
              maxLength={6}
              placeholder="••••••"
              value={otp}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                setOtp(val);
              }}
              error={otpError}
              autoFocus
              className="text-center font-bold tracking-[0.25em] text-lg h-10"
              required
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-hairline">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setAttendanceModalOpen(false)}
              disabled={submitOtpMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={submitOtpMutation.isPending}
              disabled={otp.length !== 6}
            >
              Submit OTP
            </Button>
          </div>
        </form>
      </Modal>

      {/* Success Modal */}
      <Modal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Attendance submitted"
      >
        <div className="text-center py-4 space-y-3">
          <ShieldCheck size={36} className="text-primary mx-auto" />
          <h5 className="text-[14px] font-semibold text-ink">OTP submitted successfully</h5>
          <p className="text-[13px] text-ink-subtle leading-relaxed">
            Your attendance has been recorded and is currently awaiting approval from the club head.
          </p>
          <Button onClick={() => setShowSuccessModal(false)} variant="secondary" size="sm" className="mt-2">
            Close
          </Button>
        </div>
      </Modal>

    </div>
  );
};

export default EventDetails;
