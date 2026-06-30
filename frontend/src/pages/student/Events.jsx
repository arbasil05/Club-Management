import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { eventService } from '../../services/eventService.js';
import { Card, Badge, Button, Input, Skeleton, EmptyState, ErrorState } from '../../components/UI.jsx';
import { Calendar, Search, MapPin, Clock, Award } from 'lucide-react';
import { Link } from 'react-router-dom';

const getCardStatus = (evt) => {
  if (evt.computedStatus === 'cancelled') {
    return { text: 'Cancelled', variant: 'danger', priority: 0 };
  }
  
  if (evt.attendanceStatus === 'approved') {
    return { text: '✓ Attendance Approved', variant: 'success', priority: 1 };
  }
  if (evt.attendanceStatus === 'otp_submitted') {
    return { text: 'Pending Approval', variant: 'warning', priority: 2 };
  }
  if (evt.attendanceStatus === 'registered' && evt.attendance?.attendanceOpen) {
    return { text: 'Attendance Open', variant: 'info', priority: 3 };
  }
  
  if (evt.isRegistered) {
    if (evt.computedStatus === 'completed') {
      return { text: 'Event Completed', variant: 'muted', priority: 4 };
    }
    return { text: '✓ Registered', variant: 'success', priority: 4 };
  }
  
  if (evt.computedStatus === 'completed') {
    return { text: 'Event Completed', variant: 'muted', priority: 5 };
  }
  if (evt.computedStatus === 'ongoing') {
    return { text: 'Registration Closed', variant: 'muted', priority: 5 };
  }
  if (evt.isFull) {
    return { text: 'Event Full', variant: 'danger', priority: 6 };
  }
  
  return { text: 'Registration Open', variant: 'primary', priority: 6 };
};

const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const Events = () => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('upcoming');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('date');
  const [page, setPage] = useState(1);

  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['events', { page, search, status, type, sort }],
    queryFn: () => eventService.getEvents({ page, limit: 6, search, status, type, sort }),
    keepPreviousData: true,
  });

  // Fetch my registrations to proactively check conflicts
  const { data: myRegsResponse } = useQuery({
    queryKey: ['myRegistrations'],
    queryFn: () => eventService.getMyRegistrations({ page: 1, limit: 100 }),
  });
  const myRegistrations = myRegsResponse?.data || [];

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton variant="card" className="h-32" />
          <Skeleton variant="card" className="h-32" />
          <Skeleton variant="card" className="h-32" />
          <Skeleton variant="card" className="h-32" />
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

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
            Club Events
          </h1>
          <p className="text-[13px] text-ink-subtle">Browse and register for activities</p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <Input
            placeholder="Search events..."
            value={search}
            onChange={handleSearchChange}
            className="pl-9"
          />
          <Search size={14} className="absolute left-3 top-[11px] text-ink-tertiary pointer-events-none" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:w-auto w-full">
          <select
            value={status}
            onChange={handleFilterChange(setStatus)}
            className={`${selectClass} sm:w-36`}
          >
            <option value="">All statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={type}
            onChange={handleFilterChange(setType)}
            className={`${selectClass} sm:w-36`}
          >
            <option value="">All types</option>
            <option value="everyone">Everyone</option>
            <option value="slot-limited">Slot-Limited</option>
          </select>

          <select
            value={sort}
            onChange={handleFilterChange(setSort)}
            className={`${selectClass} sm:w-40`}
          >
            <option value="date">Closest date</option>
            <option value="-date">Furthest date</option>
            <option value="-createdAt">Newest created</option>
          </select>
        </div>
      </div>

      {/* Events Grid */}
      {events.length === 0 ? (
        <EmptyState 
          title="No events found" 
          description="Adjust your search filters to view more events."
          icon={Calendar}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((evt) => {
            const statusInfo = getCardStatus(evt);
            const conflict = findConflictingRegistration(evt);

            return (
              <Card key={evt._id} className="p-4 flex flex-col justify-between hover:border-hairline-strong transition-colors" hover>
                <div className="space-y-3">
                  {/* Badge & Title */}
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[15px] font-semibold font-linear-display text-ink leading-tight">{evt.event_name}</h3>
                    <div className="flex gap-1.5 shrink-0">
                      <Badge variant={statusInfo.variant}>
                        {statusInfo.text}
                      </Badge>
                      <Badge variant="muted">
                        {evt.type}
                      </Badge>
                    </div>
                  </div>

                  <p className="text-[13px] text-ink-subtle line-clamp-2 leading-relaxed">{evt.description}</p>
                  
                  {/* Info details */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px] text-ink-muted">
                    <div className="flex items-center gap-1">
                      <Calendar size={11} className="text-ink-tertiary" />
                      <span>{fmtDate(evt.date)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock size={11} className="text-ink-tertiary" />
                      <span>{evt.start_time || 'TBD'} – {evt.end_time || 'TBD'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin size={11} className="text-ink-tertiary" />
                      <span className="truncate">{evt.venue || 'TBD'}</span>
                    </div>
                    <div className="flex items-center gap-1 text-primary font-medium font-linear-mono">
                      <Award size={11} />
                      <span>{evt.credits} cr</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-hairline/80 pt-3 mt-4">
                  {statusInfo.text === 'Registration Open' && conflict ? (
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
                  ) : (
                    <Link to={`/events/${evt._id}`} className="block w-full">
                      <Button 
                        variant={statusInfo.text === 'Registration Open' ? 'primary' : 'secondary'} 
                        size="sm" 
                        className="w-full"
                      >
                        {statusInfo.text === 'Registration Open' ? 'View & register' : 'View event details'}
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination controls */}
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

export default Events;
