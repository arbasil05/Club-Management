import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { clubService } from '../../services/clubService.js';
import { 
  Card, 
  Badge, 
  Button, 
  Input, 
  Skeleton, 
  EmptyState, 
  ErrorState 
} from '../../components/UI.jsx';
import { Compass, Users, CheckCircle, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

const Clubs = () => {
  const { user, checkAuth } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Fetch clubs
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['clubs', { page, search }],
    queryFn: () => clubService.getClubs({ page, limit: 9, search }),
    keepPreviousData: true,
  });

  // Fetch student's own requests
  const { data: requestResponse } = useQuery({
    queryKey: ['myRequests'],
    queryFn: () => clubService.getMyJoinRequests(),
    enabled: !user?.club, // only fetch if user is not in a club
  });

  // Join request mutation
  const joinMutation = useMutation({
    mutationFn: clubService.submitJoinRequest,
    onSuccess: (res) => {
      queryClient.invalidateQueries(['myRequests']);
      queryClient.invalidateQueries(['studentDashboard']);
      // Re-trigger auth check to refresh student profile in case they joined automatically
      checkAuth();
    },
  });

  // Cancel request mutation
  const cancelMutation = useMutation({
    mutationFn: clubService.cancelJoinRequest,
    onSuccess: () => {
      queryClient.invalidateQueries(['myRequests']);
      queryClient.invalidateQueries(['studentDashboard']);
      checkAuth();
    },
  });

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1); // Reset to first page
  };

  const handleJoin = async (clubId) => {
    try {
      await joinMutation.mutateAsync(clubId);
    } catch (err) {
      toast.error(err.message || 'Failed to submit join request', { title: 'Join Request Failed' });
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this pending request?')) return;
    try {
      await cancelMutation.mutateAsync(id);
    } catch (err) {
      toast.error(err.message || 'Failed to cancel join request', { title: 'Cancellation Failed' });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton variant="card" className="h-40" />
          <Skeleton variant="card" className="h-40" />
          <Skeleton variant="card" className="h-40" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const clubs = response?.data || [];
  const pagination = response?.pagination || {};
  const myRequests = requestResponse?.data || [];
  const hasPendingRequest = myRequests.some(r => r.status === 'pending');

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
            Explore Clubs
          </h1>
          <p className="text-[13px] text-ink-subtle">Discover and join student organizations</p>
        </div>
        <div className="w-full sm:w-60 relative">
          <Input
            placeholder="Search clubs..."
            value={search}
            onChange={handleSearchChange}
            className="pl-9"
          />
          <Search size={14} className="absolute left-3 top-[11px] text-ink-tertiary pointer-events-none" />
        </div>
      </div>

      {/* User Club Status Alerts */}
      {user?.club ? (
        <div className="p-3 bg-primary/5 border border-primary/15 rounded-md flex items-center gap-2.5">
          <CheckCircle size={14} className="text-primary shrink-0" />
          <p className="text-[12px] text-ink-muted leading-relaxed">
            You belong to <span className="font-semibold text-ink">Coding Club</span>. You cannot join other clubs or apply again.
          </p>
        </div>
      ) : hasPendingRequest ? (
        <div className="p-3 bg-amber-500/5 border border-amber-500/15 rounded-md flex items-center gap-2.5">
          <CheckCircle size={14} className="text-amber-400 shrink-0" />
          <p className="text-[12px] text-ink-muted leading-relaxed">
            You currently have a <span className="font-semibold text-amber-400">pending join request</span>. You must wait for review to request another club.
          </p>
        </div>
      ) : null}

      {/* Clubs Grid */}
      {clubs.length === 0 ? (
        <EmptyState 
          title="No clubs found" 
          description="Try broadening your search term."
          icon={Compass}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clubs.map((club) => {
            const isMyClub = user?.club?.toString() === club._id.toString();
            const myReq = myRequests.find(r => r.club?._id === club._id);
            const isPendingThis = myReq && myReq.status === 'pending';

            return (
              <Card key={club._id} className="p-4 flex flex-col justify-between hover:border-hairline-strong transition-colors" hover>
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="text-[15px] font-semibold font-linear-display text-ink leading-tight">{club.name}</h3>
                    {isMyClub && <Badge variant="success">Your Club</Badge>}
                    {isPendingThis && <Badge variant="warning">Pending</Badge>}
                  </div>
                  <p className="text-[13px] text-ink-subtle line-clamp-3 leading-relaxed mb-4">{club.description}</p>
                </div>

                <div className="space-y-3.5 border-t border-hairline/80 pt-3">
                  <div className="flex items-center justify-between text-[12px] text-ink-muted">
                    <div className="flex items-center gap-1">
                      <Users size={11} className="text-ink-tertiary" />
                      <span>Capacity: <span className="font-medium text-ink">{club.capacity || 'Unlimited'}</span></span>
                    </div>
                    {club.overall_head && (
                      <span className="text-ink-tertiary">
                        Head: <span className="font-medium text-ink-muted">{club.overall_head.name}</span>
                      </span>
                    )}
                  </div>

                  {!user?.club && (
                    <div className="flex gap-2">
                      <Link to={`/clubs/${club._id}`} className="flex-1">
                        <Button variant="secondary" size="xs" className="w-full">
                          Details
                        </Button>
                      </Link>
                      {user?.year === 1 && !hasPendingRequest && (
                        <Button 
                          onClick={() => handleJoin(club._id)}
                          loading={joinMutation.isPending && joinMutation.variables === club._id}
                          size="xs"
                          className="flex-1"
                        >
                          Join
                        </Button>
                      )}
                      {isPendingThis && (
                        <Button 
                          onClick={() => handleCancel(myReq._id)}
                          loading={cancelMutation.isPending && cancelMutation.variables === myReq._id}
                          variant="danger"
                          size="xs"
                          className="flex-1"
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  )}
                  {user?.club && !isMyClub && (
                    <Link to={`/clubs/${club._id}`} className="block w-full">
                      <Button variant="secondary" size="xs" className="w-full">
                        Details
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

export default Clubs;
