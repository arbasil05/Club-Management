import React, { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../contexts/ToastContext.jsx';
import { eventService } from '../../services/eventService.js';
import { attendanceService } from '../../services/attendanceService.js';
import {
  Card, Badge, Button, Skeleton, EmptyState, ErrorState, Modal,
} from '../../components/UI.jsx';
import {
  ArrowLeft, Calendar, Clock, MapPin, Award, Users, CheckCircle, XCircle,
  Clock3, AlertCircle, Edit, Trash2, Play, Eye, ShieldAlert, BarChart2,
  ChevronDown, ChevronUp, Search, Activity, Star, Zap, TrendingUp, X,
} from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const isOtpUnexpired = (expiresAt) => !!(expiresAt && new Date(expiresAt) > new Date());

const hasEventStarted = (eventDate, startTimeStr) => {
  const dt = new Date(eventDate);
  if (!startTimeStr) { dt.setHours(0, 0, 0, 0); return new Date() >= dt; }
  const clean = startTimeStr.trim().toUpperCase();
  const pm = clean.includes('PM'), am = clean.includes('AM');
  const parts = clean.replace(/[AP]M/, '').trim().split(':');
  let h = parseInt(parts[0] || '0', 10), m = parseInt(parts[1] || '0', 10);
  if (pm && h < 12) h += 12;
  if (am && h === 12) h = 0;
  dt.setHours(h, m, 0, 0);
  return new Date() >= dt;
};

const timelineIcon = (type) => {
  const map = {
    event_created: { icon: Star, color: 'text-primary bg-primary/10' },
    student_registered: { icon: Users, color: 'text-semantic-success bg-semantic-success/10' },
    otp_generated: { icon: Zap, color: 'text-amber-500 bg-amber-500/10' },
    otp_submitted: { icon: Activity, color: 'text-blue-400 bg-blue-400/10' },
    attendance_approved: { icon: CheckCircle, color: 'text-semantic-success bg-semantic-success/10' },
    attendance_rejected: { icon: XCircle, color: 'text-red-500 bg-red-500/10' },
  };
  return map[type] || { icon: Activity, color: 'text-ink-subtle bg-surface-3' };
};

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const fmtTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
const fmtDateTime = (d) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

// ─── Stat Card ─────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, sub, icon: Icon, color = 'text-primary bg-primary/10' }) => (
  <Card className="flex items-start gap-3.5 p-4">
    <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${color}`}>
      <Icon size={16} />
    </div>
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-ink-subtle font-linear-mono">{label}</p>
      <p className="text-xl font-bold font-linear-display text-ink mt-0.5">{value}</p>
      {sub && <p className="text-[11px] text-ink-tertiary mt-0.5 truncate">{sub}</p>}
    </div>
  </Card>
);

// ─── Progress Bar ──────────────────────────────────────────────────────────────
const ProgressBar = ({ value = 0, color = 'bg-primary' }) => (
  <div className="w-full bg-surface-3 rounded-full h-1.5 overflow-hidden">
    <div className={`h-1.5 rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
  </div>
);

// ─── Student Profile Modal ─────────────────────────────────────────────────────
const StudentModal = ({ student, onClose }) => (
  <Modal isOpen={!!student} onClose={onClose} title="Student profile">
    {student && (
      <div className="space-y-4 text-sm">
        <div className="flex items-center gap-3 pb-3 border-b border-hairline">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-base font-linear-display">
            {student.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-ink leading-tight">{student.name}</p>
            <p className="text-[11px] text-ink-tertiary font-linear-mono mt-0.5">{student.reg_no}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            ['Department', student.department],
            ['Year', student.year ? `Year ${student.year}` : '—'],
            ['Gender', student.gender || '—'],
            ['Phone', student.phone || '—'],
          ].map(([k, v]) => (
            <div key={k} className="bg-surface-2 rounded-md p-2.5">
              <p className="text-[11px] text-ink-subtle font-linear-mono">{k}</p>
              <p className="text-[13px] font-medium text-ink mt-0.5">{v}</p>
            </div>
          ))}
        </div>
      </div>
    )}
  </Modal>
);

// ─── OTP Modal ─────────────────────────────────────────────────────────────────
const OtpModal = ({ otp, eventName, onClose }) => (
  <Modal isOpen={!!otp} onClose={onClose} title="Attendance OTP session">
    <div className="text-center py-4 space-y-4">
      <CheckCircle size={36} className="text-semantic-success mx-auto" />
      <div>
        <h5 className="text-[14px] font-semibold text-ink font-linear-display">OTP session active</h5>
        <p className="text-[13px] text-ink-subtle mt-0.5">Announce this code to participants of <span className="font-medium text-ink">{eventName}</span></p>
      </div>
      <div className="bg-surface-2 border border-hairline py-3 px-5 rounded-lg w-fit mx-auto">
        <span className="text-3xl font-bold font-linear-mono tracking-[0.2em] pl-[0.2em] text-primary">{otp}</span>
      </div>
      <p className="text-[11px] text-ink-tertiary font-linear-mono">This code expires in ~5 minutes</p>
      <Button onClick={onClose} variant="secondary" size="sm" className="mt-2">Close</Button>
    </div>
  </Modal>
);

// ─── Main Component ────────────────────────────────────────────────────────────
const EventDashboard = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);

  // ── Queries ────────────────────────────────────────────────────────────────
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['eventDashboard', eventId],
    queryFn: () => eventService.getEventDashboard(eventId),
    refetchInterval: 30_000,
  });

  // ── Mutations ──────────────────────────────────────────────────────────────
  const invalidate = () => queryClient.invalidateQueries(['eventDashboard', eventId]);

  const startAttendanceMutation = useMutation({
    mutationFn: () => attendanceService.startAttendance(eventId),
    onSuccess: (res) => { invalidate(); setOtpModalOpen(res.data.otp); },
    onError: (err) => toast.error(err.message || 'Failed to start attendance', { title: 'Attendance Error' }),
  });

  const closeAttendanceMutation = useMutation({
    mutationFn: () => attendanceService.closeAttendance(eventId),
    onSuccess: () => { invalidate(); toast.success('Attendance session closed successfully.'); },
    onError: (err) => toast.error(err.message || 'Failed to close attendance', { title: 'Attendance Error' }),
  });

  const approveMutation = useMutation({
    mutationFn: attendanceService.approveAttendance,
    onSuccess: () => { invalidate(); queryClient.invalidateQueries(['headEvents']); },
    onError: (err) => toast.error(err.message || 'Failed to approve', { title: 'Approval Failed' }),
  });

  const rejectMutation = useMutation({
    mutationFn: attendanceService.rejectAttendance,
    onSuccess: () => { invalidate(); queryClient.invalidateQueries(['headEvents']); },
    onError: (err) => toast.error(err.message || 'Failed to reject', { title: 'Rejection Failed' }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => eventService.deleteEvent(eventId),
    onSuccess: () => { queryClient.invalidateQueries(['headEvents']); navigate('/events'); },
    onError: (err) => toast.error(err.message || 'Failed to delete event', { title: 'Delete Failed' }),
  });

  // ── Derived data ───────────────────────────────────────────────────────────
  const dashboard = response?.data;
  const event = dashboard?.event;
  const regSummary = dashboard?.registrationSummary || {};
  const attSummary = dashboard?.attendanceSummary || {};
  const students = dashboard?.registeredStudents || [];
  const attendanceRequests = dashboard?.attendanceRequests || [];
  const timeline = dashboard?.activityTimeline || [];

  const filteredStudents = useMemo(() => {
    if (!studentSearch.trim()) return students;
    const q = studentSearch.toLowerCase();
    return students.filter(r =>
      r.student?.name?.toLowerCase().includes(q) ||
      r.student?.reg_no?.toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const eventStarted = event ? hasEventStarted(event.date, event.start_time) : false;
  const isOtpActive = isOtpUnexpired(attSummary.otpExpiresAt);

  // ── Loading / Error ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => <Skeleton key={i} variant="card" className="h-28" />)}
        </div>
        <Skeleton variant="card" className="h-64" />
      </div>
    );
  }

  if (error || !event) {
    return <ErrorState message={error?.message || 'Event not found'} onRetry={refetch} />;
  }

  const statusColor = {
    upcoming: 'info', ongoing: 'success', completed: 'muted', cancelled: 'danger',
  }[event.computedStatus] || 'muted';

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to permanently delete this event?')) return;
    await deleteMutation.mutateAsync();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">

      {/* Back + Header */}
      <div className="space-y-3">
        <button
          onClick={() => navigate('/events')}
          className="flex items-center gap-1.5 text-[13px] text-ink-subtle hover:text-ink transition-colors"
        >
          <ArrowLeft size={14} />
          Back to events
        </button>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight font-linear-display leading-tight text-ink">
                {event.event_name}
              </h1>
              <Badge variant={statusColor}>{event.computedStatus}</Badge>
              <Badge variant="muted">{event.type}</Badge>
              {attSummary.attendanceOpen && (
                <Badge variant="success">Attendance open</Badge>
              )}
            </div>
            {event.description && (
              <p className="text-[13px] text-ink-subtle leading-relaxed max-w-2xl">{event.description}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-muted">
              <span className="flex items-center gap-1"><Calendar size={11} />{fmtDate(event.date)}</span>
              <span className="flex items-center gap-1"><Clock size={11} />{event.start_time} – {event.end_time}</span>
              <span className="flex items-center gap-1"><MapPin size={11} />{event.venue}</span>
              <span className="flex items-center gap-1 text-primary font-medium font-linear-mono"><Award size={11} />{event.credits} cr</span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-1.5 shrink-0">
            {event.computedStatus === 'upcoming' && (
              <Link to={`/events/${eventId}/edit`}>
                <Button variant="secondary" size="xs"><Edit size={12} />Edit</Button>
              </Link>
            )}

            {event.computedStatus !== 'cancelled' && event.computedStatus !== 'completed' && (
              <>
                {attSummary.attendanceOpen ? (
                  <>
                    {isOtpActive ? (
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => setOtpModalOpen(attSummary.currentOtp)}
                      >
                        <Eye size={12} />View OTP
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="xs"
                        onClick={() => startAttendanceMutation.mutate()}
                        loading={startAttendanceMutation.isPending}
                      >
                        <Zap size={12} />Regen OTP
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      size="xs"
                      onClick={() => closeAttendanceMutation.mutate()}
                      loading={closeAttendanceMutation.isPending}
                    >
                      <X size={12} />Close Attendance
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="primary"
                    size="xs"
                    disabled={event.computedStatus === 'upcoming'}
                    title={event.computedStatus === 'upcoming' ? 'Event has not started yet' : ''}
                    onClick={() => startAttendanceMutation.mutate()}
                    loading={startAttendanceMutation.isPending}
                  >
                    <Play size={12} />Start Attendance
                  </Button>
                )}
              </>
            )}

            {event.computedStatus === 'upcoming' && (
              <Button
                variant="danger"
                size="xs"
                onClick={handleDelete}
                loading={deleteMutation.isPending}
              >
                <Trash2 size={12} />Delete
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Top Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard
          label="Registered"
          value={regSummary.registered ?? 0}
          icon={Users}
          color="text-primary bg-primary/10"
        />
        <StatCard
          label="Pending"
          value={attSummary.pending ?? 0}
          icon={Clock3}
          color="text-amber-400 bg-amber-500/10"
        />
        <StatCard
          label="Approved"
          value={attSummary.approved ?? 0}
          icon={CheckCircle}
          color="text-semantic-success bg-semantic-success/10"
        />
        <StatCard
          label="Rejected"
          value={attSummary.rejected ?? 0}
          icon={XCircle}
          color="text-red-400 bg-red-500/10"
        />
        <StatCard
          label="Credits Given"
          value={attSummary.creditsDistributed ?? 0}
          sub={`${event.credits} pts × ${attSummary.approved ?? 0} approvals`}
          icon={Award}
          color="text-primary bg-primary/10"
        />
      </div>

      {/* Registration Dashboard */}
      <Card>
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-hairline">
          <BarChart2 size={14} className="text-primary" />
          <h2 className="text-[13px] font-medium text-ink-subtle">Registration stats</h2>
        </div>

        {event.type === 'slot-limited' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Capacity', value: regSummary.capacity ?? '—' },
                { label: 'Registered', value: regSummary.registered ?? 0 },
                { label: 'Remaining', value: regSummary.remaining ?? 0 },
                { label: 'Fill Rate', value: `${regSummary.percentage ?? 0}%` },
              ].map(({ label, value }) => (
                <div key={label} className="bg-surface-2 rounded-md p-3 text-center">
                  <p className="text-[11px] text-ink-subtle font-linear-mono">{label}</p>
                  <p className="text-xl font-bold text-ink mt-0.5">{value}</p>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[12px] text-ink-subtle">
                <span>Progress</span>
                <span>{regSummary.percentage ?? 0}% filled</span>
              </div>
              <ProgressBar
                value={regSummary.percentage ?? 0}
                color={(regSummary.percentage ?? 0) >= 90 ? 'bg-red-500' : (regSummary.percentage ?? 0) >= 60 ? 'bg-amber-500' : 'bg-semantic-success'}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-surface-2 rounded-md p-3 text-center">
              <p className="text-[11px] text-ink-subtle font-linear-mono">Registered Students</p>
              <p className="text-xl font-bold text-ink mt-0.5">{regSummary.registered ?? 0}</p>
            </div>
            <div className="bg-surface-2 rounded-md p-3 text-center">
              <p className="text-[11px] text-ink-subtle font-linear-mono">Capacity</p>
              <p className="text-xl font-bold text-ink mt-0.5">∞ Unlimited</p>
            </div>
          </div>
        )}
      </Card>

      {/* Attendance Dashboard */}
      <Card>
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-hairline">
          <ShieldAlert size={14} className="text-primary" />
          <h2 className="text-[13px] font-medium text-ink-subtle">Attendance overview</h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          {[
            { label: 'Attendance Open', value: attSummary.attendanceOpen ? 'Yes' : 'No', color: attSummary.attendanceOpen ? 'text-semantic-success' : 'text-ink-subtle' },
            { label: 'OTP Active', value: isOtpActive ? 'Yes' : 'No', color: isOtpActive ? 'text-amber-400' : 'text-ink-subtle' },
            { label: 'Attendance Rate', value: `${attSummary.attendanceRate ?? 0}%`, color: 'text-primary' },
            { label: 'Total Submissions', value: attendanceRequests.length, color: 'text-ink' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-surface-2 rounded-md p-3 text-center">
              <p className="text-[11px] text-ink-subtle font-linear-mono">{label}</p>
              <p className={`text-xl font-bold mt-0.5 ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {attSummary.attendanceRate > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-[12px] text-ink-subtle">
              <span>Approval Rate</span>
              <span>{attSummary.attendanceRate}% of registered students approved</span>
            </div>
            <ProgressBar value={attSummary.attendanceRate} color="bg-semantic-success" />
          </div>
        )}
      </Card>

      {/* Registered Students Table */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-2 border-b border-hairline">
          <div className="flex items-center gap-2">
            <Users size={14} className="text-primary" />
            <h2 className="text-[13px] font-medium text-ink-subtle">
              Registered students
              <span className="ml-1.5 text-ink-tertiary">({students.length})</span>
            </h2>
          </div>
          <div className="relative max-w-xs w-full sm:w-auto">
            <Search size={13} className="absolute left-3 top-2.5 text-ink-tertiary" />
            <input
              type="text"
              placeholder="Search by name or reg no…"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              className="w-full bg-surface-2 border border-hairline rounded-md text-ink text-xs py-1.5 pl-8 pr-3 focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        {students.length === 0 ? (
          <EmptyState
            title="No registrations yet"
            description="Students who register for this event will appear here."
            icon={Users}
          />
        ) : filteredStudents.length === 0 ? (
          <EmptyState title="No matching students" description="Try a different search query." icon={Search} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-medium text-ink-tertiary font-linear-mono">
                  <th className="py-2 px-3">Student</th>
                  <th className="py-2 px-3">Reg No</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3">Year</th>
                  <th className="py-2 px-3">Registered At</th>
                  <th className="py-2 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((reg) => (
                  <tr
                    key={reg._id}
                    className="border-b border-hairline/50 hover:bg-surface-2/30 cursor-pointer transition-colors"
                    onClick={() => setSelectedStudent(reg.student)}
                  >
                    <td className="px-3 py-2.5 font-medium text-ink">{reg.student?.name}</td>
                    <td className="px-3 py-2.5 text-xs font-linear-mono text-ink-subtle">{reg.student?.reg_no}</td>
                    <td className="px-3 py-2.5 text-ink-muted text-xs">{reg.student?.department}</td>
                    <td className="px-3 py-2.5 text-ink-muted text-xs">Year {reg.student?.year}</td>
                    <td className="px-3 py-2.5 text-ink-muted text-xs">{fmtDateTime(reg.registeredAt || reg.createdAt)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <Badge variant="success">Registered</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Attendance Requests */}
      <Card>
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-hairline">
          <AlertCircle size={14} className="text-primary" />
          <h2 className="text-[13px] font-medium text-ink-subtle">
            Attendance requests
            <span className="ml-1.5 text-ink-tertiary">({attendanceRequests.length})</span>
          </h2>
        </div>

        {attendanceRequests.length === 0 ? (
          <EmptyState
            title="No submissions yet"
            description="Students who submit the OTP will appear here for your review."
            icon={AlertCircle}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-medium text-ink-tertiary font-linear-mono">
                  <th className="py-2 px-3">Student</th>
                  <th className="py-2 px-3">Reg No</th>
                  <th className="py-2 px-3">Submitted At</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {attendanceRequests.map((req) => {
                  const isPending = req.status === 'pending';
                  const statusVariant = { pending: 'warning', approved: 'success', rejected: 'danger' }[req.status] || 'muted';
                  const appLoading = approveMutation.isPending && approveMutation.variables === req._id;
                  const rejLoading = rejectMutation.isPending && rejectMutation.variables === req._id;

                  return (
                    <tr key={req._id} className="border-b border-hairline/50 hover:bg-surface-2/30 transition-colors">
                      <td className="px-3 py-2.5 font-medium text-ink">{req.student?.name}</td>
                      <td className="px-3 py-2.5 text-xs font-linear-mono text-ink-subtle">{req.student?.reg_no}</td>
                      <td className="px-3 py-2.5 text-xs text-ink-muted">{fmtDateTime(req.otpSubmittedAt || req.createdAt)}</td>
                      <td className="px-3 py-2.5"><Badge variant={statusVariant}>{req.status}</Badge></td>
                      <td className="px-3 py-2.5 text-right">
                        {isPending ? (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="xs"
                              variant="danger"
                              loading={rejLoading}
                              onClick={() => rejectMutation.mutate(req._id)}
                            >
                              Reject
                            </Button>
                            <Button
                              size="xs"
                              loading={appLoading}
                              onClick={() => approveMutation.mutate(req._id)}
                            >
                              Approve
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[12px] text-ink-tertiary font-linear-mono">
                            {req.approvedAt ? `Reviewed ${fmtDateTime(req.approvedAt)}` : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Activity Timeline */}
      <Card>
        <button
          onClick={() => setShowTimeline(v => !v)}
          className="w-full flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <TrendingUp size={14} className="text-primary" />
            <h2 className="text-[13px] font-medium text-ink-subtle">
              Activity timeline
              <span className="ml-1.5 text-ink-tertiary">({timeline.length} events)</span>
            </h2>
          </div>
          {showTimeline ? <ChevronUp size={16} className="text-ink-subtle" /> : <ChevronDown size={16} className="text-ink-subtle" />}
        </button>

        {showTimeline && (
          <div className="mt-4 space-y-0">
            {timeline.length === 0 ? (
              <EmptyState title="No activity yet" description="Timeline events will appear here as activity occurs." icon={Activity} />
            ) : (
              <div className="relative pl-5 border-l border-hairline space-y-3">
                {timeline.map((item, i) => {
                  const { icon: Icon, color } = timelineIcon(item.type);
                  return (
                    <div key={i} className="relative flex items-start gap-3">
                      <div className={`absolute -left-[1.625rem] w-6 h-6 rounded-full flex items-center justify-center border border-canvas ${color}`}>
                        <Icon size={10} />
                      </div>
                      <div className="pt-0.5 min-w-0">
                        <p className="text-[13px] text-ink leading-snug">{item.label}</p>
                        <p className="text-[11px] text-ink-tertiary font-linear-mono mt-0.5">{fmtDateTime(item.at)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Modals */}
      <StudentModal student={selectedStudent} onClose={() => setSelectedStudent(null)} />
      <OtpModal otp={otpModalOpen} eventName={event.event_name} onClose={() => setOtpModalOpen(false)} />

    </div>
  );
};

export default EventDashboard;
