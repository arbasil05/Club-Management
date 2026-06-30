import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { eventService } from '../../services/eventService.js';
import { Card, Badge, Button, Skeleton, EmptyState, ErrorState } from '../../components/UI.jsx';
import { Calendar, Ticket, MapPin, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

const MyRegistrations = () => {
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['myRegistrations'],
    queryFn: () => eventService.getMyRegistrations({ page: 1, limit: 20 }),
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <Skeleton variant="card" className="h-28" />
        <Skeleton variant="card" className="h-28" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const registrations = response?.data || [];

  const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
          My Registrations
        </h1>
        <p className="text-[13px] text-ink-subtle">Review your registered upcoming activities and seminars</p>
      </div>

      {/* Registrations list */}
      {registrations.length === 0 ? (
        <EmptyState 
          title="No registered events" 
          description="You are not registered for any upcoming events."
          icon={Ticket}
          actionText="Browse events"
          onAction={() => window.location.href = '/events'}
        />
      ) : (
        <div className="space-y-3">
          {registrations.map((reg) => {
            const evt = reg.event || {};

            return (
              <Card key={reg._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4" hover>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-[15px] font-semibold font-linear-display text-ink leading-tight">{evt.event_name}</h3>
                    <Badge variant="success">Active</Badge>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-ink-tertiary font-linear-mono">
                    <span className="flex items-center gap-1">
                      <Calendar size={11} />
                      {fmtDate(evt.date)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={11} />
                      {evt.start_time} – {evt.end_time}
                    </span>
                    {evt.venue && (
                      <span className="flex items-center gap-1">
                        <MapPin size={11} />
                        {evt.venue}
                      </span>
                    )}
                  </div>
                </div>

                <Link to={`/events/${evt._id}`} className="sm:w-auto w-full">
                  <Button variant="secondary" size="xs" className="sm:w-auto w-full">
                    View Details
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      )}

    </div>
  );
};

export default MyRegistrations;
