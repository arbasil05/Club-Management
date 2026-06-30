import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { clubService } from '../../services/clubService.js';
import { Card, Badge, Button, Skeleton, ErrorState } from '../../components/UI.jsx';
import { Compass, Users, CheckCircle, ArrowLeft } from 'lucide-react';

const ClubDetails = () => {
  const { clubId } = useParams();
  const navigate = useNavigate();
  const { user, checkAuth } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();

  // Load all clubs to find this club in memory
  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['clubs', 'details-list'],
    queryFn: () => clubService.getClubs({ page: 1, limit: 100 }),
  });

  const { data: requestResponse } = useQuery({
    queryKey: ['myRequests'],
    queryFn: () => clubService.getMyJoinRequests(),
    enabled: !user?.club,
  });

  const joinMutation = useMutation({
    mutationFn: clubService.submitJoinRequest,
    onSuccess: () => {
      queryClient.invalidateQueries(['myRequests']);
      queryClient.invalidateQueries(['studentDashboard']);
      checkAuth();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: clubService.cancelJoinRequest,
    onSuccess: () => {
      queryClient.invalidateQueries(['myRequests']);
      queryClient.invalidateQueries(['studentDashboard']);
      checkAuth();
    },
  });

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this pending request?')) return;
    try {
      await cancelMutation.mutateAsync(myReq._id);
    } catch (err) {
      toast.error(err.message || 'Failed to cancel join request', { title: 'Cancellation Failed' });
    }
  };

  const club = response?.data?.find((c) => c._id === clubId);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="line" className="w-1/4 h-8" />
        <Skeleton variant="card" className="h-64" />
      </div>
    );
  }

  if (error || !club) {
    return (
      <ErrorState 
        message={error?.message || 'Club details could not be found.'} 
        onRetry={refetch} 
      />
    );
  }

  const isMyClub = user?.club?.toString() === club._id.toString();
  const myRequests = requestResponse?.data || [];
  const myReq = myRequests.find((r) => r.club?._id === club._id);
  const isPendingThis = myReq && myReq.status === 'pending';
  const hasPendingRequest = myRequests.some((r) => r.status === 'pending');

  const handleJoin = async () => {
    try {
      await joinMutation.mutateAsync(club._id);
    } catch (err) {
      toast.error(err.message || 'Failed to submit join request', { title: 'Join Request Failed' });
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Back button */}
      <div>
        <Link to="/clubs" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-subtle hover:text-ink transition-colors">
          <ArrowLeft size={14} />
          Back to clubs
        </Link>
      </div>

      {/* Main club card */}
      <Card className="space-y-5">
        
        {/* Header Title block */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-hairline pb-3">
          <div>
            <div className="flex items-center gap-3 mb-1.5 flex-wrap">
              <h1 className="text-2xl font-semibold tracking-tight font-linear-display leading-tight text-ink">
                {club.name}
              </h1>
              {isMyClub && <Badge variant="success">Your Club</Badge>}
              {isPendingThis && <Badge variant="warning">Application Pending</Badge>}
            </div>
            {club.overall_head && (
              <p className="text-[13px] text-ink-subtle">
                Directed by <span className="font-semibold text-ink">{club.overall_head.name}</span> ({club.overall_head.department})
              </p>
            )}
          </div>
          
          {/* Join action */}
          {!user?.club && user?.year === 1 && (
            <div>
              {!hasPendingRequest && (
                <Button 
                  onClick={handleJoin} 
                  loading={joinMutation.isPending}
                  size="sm"
                >
                  Request to join club
                </Button>
              )}
              {isPendingThis && (
                <Button 
                  onClick={handleCancel} 
                  loading={cancelMutation.isPending}
                  variant="danger"
                  size="sm"
                >
                  Cancel request
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Long description section */}
        <div className="space-y-2">
          <h3 className="text-[13px] font-medium text-ink-subtle">About the club</h3>
          <p className="text-[13px] text-ink-muted leading-relaxed whitespace-pre-line">
            {club.description || 'No description provided for this organization.'}
          </p>
        </div>

        {/* Attributes details grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-hairline pt-4">
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Max Capacity Limit</span>
            <span className="text-sm font-semibold text-ink flex items-center gap-2">
              <Users size={14} className="text-primary" />
              {club.capacity ? `${club.capacity} Students` : 'Unlimited'}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Overall Head Representative</span>
            <span className="text-sm font-semibold text-ink">
              {club.overall_head ? `${club.overall_head.name} (${club.overall_head.reg_no})` : 'TBD'}
            </span>
          </div>
        </div>

      </Card>

    </div>
  );
};

export default ClubDetails;
