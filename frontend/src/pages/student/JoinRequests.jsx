import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../contexts/ToastContext.jsx';
import { clubService } from '../../services/clubService.js';
import { 
  Card, 
  Badge, 
  Button, 
  Skeleton, 
  EmptyState, 
  ErrorState 
} from '../../components/UI.jsx';
import { FileText, Trash2, Calendar } from 'lucide-react';

const JoinRequests = () => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: response, isLoading, error, refetch } = useQuery({
    queryKey: ['myRequests'],
    queryFn: () => clubService.getMyJoinRequests(),
  });

  const cancelMutation = useMutation({
    mutationFn: clubService.cancelJoinRequest,
    onSuccess: () => {
      queryClient.invalidateQueries(['myRequests']);
      queryClient.invalidateQueries(['studentDashboard']);
    },
  });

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
        <Skeleton variant="card" className="h-28" />
        <Skeleton variant="card" className="h-28" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} onRetry={refetch} />;
  }

  const requests = response?.data || [];

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
          Join Requests
        </h1>
        <p className="text-[13px] text-ink-subtle">Track the application status of your club memberships</p>
      </div>

      {/* Requests list */}
      {requests.length === 0 ? (
        <EmptyState 
          title="No join requests" 
          description="You haven't applied to any clubs yet."
          icon={FileText}
        />
      ) : (
        <div className="space-y-3">
          {requests.map((req) => {
            const badgeVariants = {
              pending: 'warning',
              approved: 'success',
              rejected: 'danger',
            };

            return (
              <Card key={req._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4" hover>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-[15px] font-semibold font-linear-display text-ink leading-tight">{req.club?.name || 'Unknown Club'}</h3>
                    <Badge variant={badgeVariants[req.status]}>{req.status}</Badge>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-ink-tertiary font-linear-mono">
                    <span className="flex items-center gap-1">
                      <Calendar size={11} />
                      Applied: {new Date(req.createdAt).toLocaleDateString()}
                    </span>
                    {req.reviewedAt && (
                      <span>
                        Reviewed: {new Date(req.reviewedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  {req.reviewedBy && (
                    <p className="text-[12px] text-ink-muted leading-relaxed">
                      Reviewed by: <span className="font-semibold text-ink">{req.reviewedBy.name}</span>
                    </p>
                  )}
                </div>

                {req.status === 'pending' && (
                  <Button
                    onClick={() => handleCancel(req._id)}
                    loading={cancelMutation.isPending && cancelMutation.variables === req._id}
                    variant="danger"
                    size="xs"
                    className="sm:w-auto w-full"
                  >
                    <Trash2 size={12} />
                    Cancel
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}

    </div>
  );
};

export default JoinRequests;
