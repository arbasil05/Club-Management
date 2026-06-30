import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { clubService } from '../../services/clubService.js';
import { Card, Badge, Button, Skeleton, EmptyState, ErrorState } from '../../components/UI.jsx';
import { UserCheck, Check, X, Calendar } from 'lucide-react';

const JoinRequests = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(1);

  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['clubRequests', user?.club, page],
    queryFn: () => clubService.getClubJoinRequests(user.club, { page, limit: 10, status: 'pending' }),
    enabled: !!user?.club,
  });

  const approveMutation = useMutation({
    mutationFn: clubService.approveJoinRequest,
    onSuccess: () => {
      queryClient.invalidateQueries(['clubRequests']);
      queryClient.invalidateQueries(['headDashboard']);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: clubService.rejectJoinRequest,
    onSuccess: () => {
      queryClient.invalidateQueries(['clubRequests']);
      queryClient.invalidateQueries(['headDashboard']);
    },
  });

  const approveAllMutation = useMutation({
    mutationFn: () => clubService.approveAllJoinRequests(user.club),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['clubRequests']);
      queryClient.invalidateQueries(['headDashboard']);
      toast.success(res.message || 'Approved all join requests successfully!', { title: 'Success' });
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to approve all requests', { title: 'Approval Failed' });
    }
  });

  const handleApprove = async (id) => {
    try {
      await approveMutation.mutateAsync(id);
    } catch (err) {
      toast.error(err.message || 'Failed to approve request', { title: 'Approval Failed' });
    }
  };

  const handleReject = async (id) => {
    try {
      await rejectMutation.mutateAsync(id);
    } catch (err) {
      toast.error(err.message || 'Failed to reject request', { title: 'Rejection Failed' });
    }
  };

  const handleApproveAll = async () => {
    if (!confirm('Are you sure you want to approve all pending requests?')) return;
    try {
      await approveAllMutation.mutateAsync();
    } catch (err) {
      // Toast handles error in onError
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <Skeleton variant="card" className="h-28" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const requests = response?.data || [];
  const pagination = response?.pagination || {};

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
            Join Applications
          </h1>
          <p className="text-[13px] text-ink-subtle">Review first-year student requests to join your club</p>
        </div>
        {requests.length > 0 && (
          <Button
            onClick={handleApproveAll}
            loading={approveAllMutation.isPending}
            size="sm"
            className="sm:w-auto w-full"
          >
            Approve All
          </Button>
        )}
      </div>

      {/* Requests List */}
      {requests.length === 0 ? (
        <EmptyState 
          title="No pending requests" 
          description="There are currently no new join requests awaiting review."
          icon={UserCheck}
        />
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <Card key={req._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4" hover>
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[15px] font-semibold font-linear-display text-ink leading-tight">{req.studentName || req.student?.name}</h3>
                  <Badge variant="warning">Pending Review</Badge>
                </div>
                
                <div className="flex items-center gap-3 text-[11px] text-ink-tertiary font-linear-mono">
                  <span>Dept: {req.department || req.student?.department}</span>
                  <span className="text-hairline-strong">·</span>
                  <span>Year: {req.year || req.student?.year}</span>
                  <span className="text-hairline-strong">·</span>
                  <span className="flex items-center gap-1">
                    <Calendar size={11} />
                    Applied: {new Date(req.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 sm:w-auto w-full">
                <Button
                  onClick={() => handleReject(req._id)}
                  loading={rejectMutation.isPending && rejectMutation.variables === req._id}
                  variant="danger"
                  size="xs"
                  className="flex-1 sm:flex-none"
                >
                  <X size={12} className="mr-1" />
                  Reject
                </Button>
                <Button
                  onClick={() => handleApprove(req._id)}
                  loading={approveMutation.isPending && approveMutation.variables === req._id}
                  size="xs"
                  className="flex-1 sm:flex-none"
                >
                  <Check size={12} className="mr-1" />
                  Approve
                </Button>
              </div>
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

export default JoinRequests;
