import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { eventService } from '../../services/eventService.js';
import { Button, Input, Card } from '../../components/UI.jsx';
import { ArrowLeft, Calendar } from 'lucide-react';

const getTodayDateString = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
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

const CreateEvent = () => {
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
  });

  const [validationErrors, setValidationErrors] = useState({});
  const [backendError, setBackendError] = useState('');

  // Revalidate form on state change to immediately flag errors
  useEffect(() => {
    const errors = runValidation(formData);
    setValidationErrors(errors);
  }, [formData]);

  const createMutation = useMutation({
    mutationFn: eventService.createEvent,
    onSuccess: () => {
      queryClient.invalidateQueries(['headEvents']);
      queryClient.invalidateQueries(['headDashboard']);
      navigate('/events');
    },
    onError: (err) => {
      setBackendError(err.message || 'Failed to create event');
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
    createMutation.mutate(payload);
  };

  const hasErrors = Object.keys(validationErrors).length > 0;
  const isFormIncomplete = !formData.event_name || !formData.date || !formData.start_time || !formData.end_time;
  const isSubmitDisabled = hasErrors || isFormIncomplete || createMutation.isPending;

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
          <Calendar size={16} className="text-primary" />
          <h1 className="text-lg font-semibold tracking-tight font-linear-display text-ink">
            Create club event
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              loading={createMutation.isPending}
              disabled={isSubmitDisabled}
              size="sm"
            >
              Create event
            </Button>
          </div>

        </form>
      </Card>

    </div>
  );
};

export default CreateEvent;
