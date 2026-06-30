import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { eventService } from '../../services/eventService.js';
import { Button, Input, Card, Skeleton, ErrorState } from '../../components/UI.jsx';
import { ArrowLeft, Edit } from 'lucide-react';

const getTodayDateString = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const formatDateForInput = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatTimeForInput = (timeStr) => {
  if (!timeStr) return '';
  const cleanStr = timeStr.trim().toUpperCase();
  
  if (/^\d{2}:\d{2}$/.test(cleanStr)) {
    return cleanStr;
  }
  
  const match = cleanStr.match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/);
  if (match) {
    let hours = parseInt(match[1], 10);
    const minutes = match[2];
    const period = match[3];
    
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    
    return `${String(hours).padStart(2, '0')}:${minutes}`;
  }
  
  return '';
};

const runValidation = (data) => {
  const errors = {};
  
  // Event Name
  if (!data.event_name.trim()) {
    errors.event_name = 'Event name is required';
  }

  // Date
  if (!data.date) {
    errors.date = 'Event date is required';
  } else {
    const todayStr = getTodayDateString();
    if (data.date < todayStr) {
      errors.date = 'Event date cannot be in the past';
    }
  }

  // Start Time
  if (!data.start_time) {
    errors.start_time = 'Start time is required';
  }

  // End Time
  if (!data.end_time) {
    errors.end_time = 'End time is required';
  }

  // Time comparisons
  if (data.start_time && data.end_time) {
    if (data.date) {
      const todayStr = getTodayDateString();
      if (data.date === todayStr) {
        const now = new Date();
        const currentStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        if (data.start_time <= currentStr) {
          errors.start_time = 'Start time must be later than the current time';
        }
      }
    }
    
    if (data.end_time <= data.start_time) {
      errors.end_time = 'End time must be later than start time';
    }
  }

  // Capacity (if slot-limited)
  if (data.type === 'slot-limited') {
    const capNum = Number(data.capacity);
    if (data.capacity === '' || isNaN(capNum) || capNum <= 0 || !Number.isInteger(capNum)) {
      errors.capacity = 'Capacity must be a positive integer greater than zero';
    }
  }

  // Credits
  const credsNum = Number(data.credits);
  if (data.credits === '' || isNaN(credsNum) || credsNum < 0 || !Number.isInteger(credsNum)) {
    errors.credits = 'Credits must be a non-negative integer';
  }

  return errors;
};

const EditEvent = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    event_name: '',
    description: '',
    venue: '',
    date: '',
    start_time: '',
    end_time: '',
    capacity: 30,
    type: 'everyone',
    credits: 10,
    status: 'upcoming'
  });

  const [validationErrors, setValidationErrors] = useState({});
  const [backendError, setBackendError] = useState('');

  // Fetch event details
  const { data: response, isLoading, error: queryError, refetch } = useQuery({
    queryKey: ['eventDetails', eventId],
    queryFn: () => eventService.getEventById(eventId),
  });

  useEffect(() => {
    if (response?.data?.event) {
      const evt = response.data.event;
      setFormData({
        event_name: evt.event_name || '',
        description: evt.description || '',
        venue: evt.venue || '',
        date: formatDateForInput(evt.date),
        start_time: formatTimeForInput(evt.start_time),
        end_time: formatTimeForInput(evt.end_time),
        capacity: evt.capacity || 30,
        type: evt.type || 'everyone',
        credits: evt.credits || 10,
        status: evt.status || 'upcoming'
      });
    }
  }, [response]);

  // Revalidate form on state change
  useEffect(() => {
    const errors = runValidation(formData);
    setValidationErrors(errors);
  }, [formData]);

  const updateMutation = useMutation({
    mutationFn: (data) => eventService.updateEvent(eventId, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['headEvents']);
      queryClient.invalidateQueries(['eventDetails', eventId]);
      queryClient.invalidateQueries(['headDashboard']);
      navigate('/events');
    },
    onError: (err) => {
      setBackendError(err.message || 'Failed to update event');
    },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    let cleanValue = value;

    if (name === 'capacity' || name === 'credits') {
      const digitsOnly = value.replace(/[^0-9]/g, '');
      cleanValue = digitsOnly === '' ? '' : parseInt(digitsOnly, 10);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: cleanValue,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = runValidation(formData);
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      
      const firstInvalidField = Object.keys(errors)[0];
      const element = document.getElementsByName(firstInvalidField)[0];
      if (element) {
        element.focus();
      }
      return;
    }

    setBackendError('');
    const payload = {
      ...formData,
      capacity: formData.type === 'everyone' ? undefined : formData.capacity
    };
    updateMutation.mutate(payload);
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <Skeleton variant="card" className="h-64" />
      </div>
    );
  }

  if (queryError) {
    return <ErrorState message={queryError.message} onRetry={refetch} />;
  }

  const hasErrors = Object.keys(validationErrors).length > 0;
  const isFormIncomplete = !formData.event_name || !formData.date || !formData.start_time || !formData.end_time;
  const isSubmitDisabled = hasErrors || isFormIncomplete || updateMutation.isPending;

  const selectClass = 'h-9 bg-surface-1 border border-hairline rounded-md text-ink text-sm px-3 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors duration-150 w-full';

  return (
    <div className="space-y-5 max-w-xl mx-auto animate-in fade-in duration-200">
      
      {/* Back link */}
      <div>
        <Link to="/events" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-subtle hover:text-ink transition-colors">
          <ArrowLeft size={14} />
          Back to events
        </Link>
      </div>

      <Card className="space-y-5">
        <div className="border-b border-hairline pb-3 flex items-center gap-2">
          <Edit size={16} className="text-primary" />
          <h1 className="text-lg font-semibold tracking-tight font-linear-display text-ink">
            Edit event configuration
          </h1>
        </div>

        {backendError && (
          <div className="p-3 bg-red-500/8 border border-red-500/15 rounded-md text-[13px] text-red-400 font-medium">
            {backendError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          <Input
            label="Event Name"
            name="event_name"
            placeholder="e.g. Annual Programming Hackathon"
            value={formData.event_name}
            onChange={handleChange}
            error={validationErrors.event_name}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-ink-subtle">Description</label>
            <textarea
              name="description"
              placeholder="Describe event schedule, requirements, and topic..."
              value={formData.description}
              onChange={handleChange}
              rows={4}
              className="bg-surface-1 border border-hairline rounded-md text-ink text-sm py-2 px-3 placeholder:text-ink-tertiary focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors duration-150 w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Venue / Location"
              name="venue"
              placeholder="e.g. Galileo Hall"
              value={formData.venue}
              onChange={handleChange}
            />

            <Input
              label="Event Date"
              name="date"
              type="date"
              min={getTodayDateString()}
              value={formData.date}
              onChange={handleChange}
              error={validationErrors.date}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Time"
              name="start_time"
              type="time"
              value={formData.start_time}
              onChange={handleChange}
              error={validationErrors.start_time}
              required
            />

            <Input
              label="End Time"
              name="end_time"
              type="time"
              value={formData.end_time}
              onChange={handleChange}
              error={validationErrors.end_time}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-ink-subtle">Event Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={selectClass}
              >
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-ink-subtle">Event Type</label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className={selectClass}
              >
                <option value="everyone">Everyone</option>
                <option value="slot-limited">Slot-Limited</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Seat Capacity"
              name="capacity"
              type="number"
              min={1}
              value={formData.type === 'everyone' ? '' : formData.capacity}
              onChange={handleChange}
              error={validationErrors.capacity}
              disabled={formData.type === 'everyone'}
            />

            <Input
              label="Credits Points"
              name="credits"
              type="number"
              min={0}
              value={formData.credits}
              onChange={handleChange}
              error={validationErrors.credits}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-hairline">
            <Link to="/events">
              <Button variant="secondary" type="button" size="sm">Cancel</Button>
            </Link>
            <Button 
              type="submit" 
              loading={updateMutation.isPending}
              disabled={isSubmitDisabled}
              size="sm"
            >
              Save changes
            </Button>
          </div>

        </form>
      </Card>

    </div>
  );
};

export default EditEvent;
