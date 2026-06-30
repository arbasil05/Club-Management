import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { notificationService } from '../../services/notificationService.js';
import { 
  Card, 
  Badge, 
  Button, 
  Input, 
  Skeleton, 
  EmptyState, 
  ErrorState 
} from '../../components/UI.jsx';
import { Bell, Check, Send, Search } from 'lucide-react';

const Notifications = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [readFilter, setReadFilter] = useState(''); // '', 'true', 'false'
  const [page, setPage] = useState(1);

  // Form states for Head to write a notification
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  // Fetch notifications
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['notifications', { page, search, read: readFilter }],
    queryFn: () => notificationService.getNotifications({ page, limit: 10, search, read: readFilter }),
    keepPreviousData: true,
  });

  // Fetch unread count
  const { data: unreadResponse } = useQuery({
    queryKey: ['unreadNotificationCount'],
    queryFn: notificationService.getUnreadCount,
    enabled: user?.role === 'student',
  });

  // Mark read mutation
  const readMutation = useMutation({
    mutationFn: notificationService.readNotification,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['unreadNotificationCount']);
      queryClient.invalidateQueries(['studentDashboard']);
    },
  });

  // Create notification mutation
  const createMutation = useMutation({
    mutationFn: notificationService.createNotification,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['headDashboard']);
      setTitle('');
      setMessage('');
      toast.success('Announcement sent to all club members.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to dispatch notification', { title: 'Send Failed' });
    },
  });

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleReadFilterChange = (e) => {
    setReadFilter(e.target.value);
    setPage(1);
  };

  const handleMarkRead = async (id) => {
    try {
      await readMutation.mutateAsync(id);
    } catch (err) {
      toast.error(err.message || 'Failed to mark as read', { title: 'Error' });
    }
  };

  const handleCreateNotification = (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      toast.error('Please enter both title and message');
      return;
    }
    createMutation.mutate({ title: title.trim(), message: message.trim() });
  };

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

  const notifications = response?.data || [];
  const pagination = response?.pagination || {};
  const unreadCount = unreadResponse?.data?.count || 0;

  const selectClass = 'h-9 bg-surface-1 border border-hairline rounded-md text-ink text-sm px-3 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors duration-150 w-full';

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
            Notifications Center
          </h1>
          <p className="text-[13px] text-ink-subtle">
            {user?.role === 'head' 
              ? 'Send and manage announcements for your club members' 
              : 'Stay updated with announcements and alerts from your club'}
          </p>
        </div>
        {user?.role === 'student' && unreadCount > 0 && (
          <Badge variant="danger">{unreadCount} unread</Badge>
        )}
      </div>

      {/* Write Announcement Panel (Head Only) */}
      {user?.role === 'head' && (
        <Card className="p-4 space-y-4 border-primary/15 bg-primary/4">
          <div className="flex items-center gap-2 border-b border-primary/15 pb-2">
            <Send size={14} className="text-primary" />
            <h3 className="text-[13px] font-medium text-ink-subtle">Compose new announcement</h3>
          </div>

          <form onSubmit={handleCreateNotification} className="space-y-3.5">

            <Input
              label="Notification Title"
              placeholder="e.g. Critical Update: Lab session rescheduled"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={createMutation.isPending}
              required
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-ink-subtle">Announcement Message</label>
              <textarea
                placeholder="Write message details..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                disabled={createMutation.isPending}
                className="bg-surface-1 border border-hairline rounded-md text-ink text-sm py-2 px-3 placeholder:text-ink-tertiary focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors duration-150 w-full"
                required
              />
            </div>

            <div className="flex justify-end pt-1">
              <Button type="submit" loading={createMutation.isPending} size="sm">
                Send Notification
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Controls and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="flex-1 relative">
          <Input
            placeholder="Search notifications..."
            value={search}
            onChange={handleSearchChange}
            className="pl-9"
          />
          <Search size={14} className="absolute left-3 top-[11px] text-ink-tertiary pointer-events-none" />
        </div>

        {/* Read status filter (student only) */}
        {user?.role === 'student' ? (
          <select
            value={readFilter}
            onChange={handleReadFilterChange}
            className={`${selectClass} sm:w-40`}
          >
            <option value="">All notifications</option>
            <option value="false">Unread only</option>
            <option value="true">Read only</option>
          </select>
        ) : (
          <div className="flex items-center text-[12px] text-ink-subtle italic px-2">
            Viewing dispatch log
          </div>
        )}
      </div>

      {/* Notifications list */}
      {notifications.length === 0 ? (
        <EmptyState 
          title="No notifications" 
          description="There are no announcements to display."
          icon={Bell}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <Card 
              key={notif._id} 
              className={`p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors duration-150
                ${user?.role === 'student' && !notif.read ? 'border-primary/20 bg-primary/4' : ''}
              `}
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[14px] font-semibold text-ink leading-tight">{notif.title}</h3>
                  {user?.role === 'student' && !notif.read && (
                    <Badge variant="danger">New</Badge>
                  )}
                </div>
                <p className="text-[13px] text-ink-muted leading-relaxed whitespace-pre-line">{notif.message}</p>
                <div className="flex items-center gap-3 text-[11px] text-ink-tertiary font-linear-mono">
                  <span>By: {notif.createdBy?.name || 'Club Admin'}</span>
                  <span className="text-hairline-strong">·</span>
                  <span>Sent: {new Date(notif.createdAt).toLocaleString()}</span>
                </div>
              </div>

              {/* Action for student to mark as read */}
              {user?.role === 'student' && !notif.read && (
                <Button
                  onClick={() => handleMarkRead(notif._id)}
                  loading={readMutation.isPending && readMutation.variables === notif._id}
                  variant="secondary"
                  size="xs"
                  className="sm:w-auto w-full border-primary/15 text-primary hover:bg-primary/10"
                >
                  <Check size={12} />
                  Mark Read
                </Button>
              )}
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

export default Notifications;
