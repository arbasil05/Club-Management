import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card } from '../components/UI.jsx';
import { ShieldAlert } from 'lucide-react';

const Unauthorized = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
      <div className="w-full max-w-sm text-center">
        <Card className="flex flex-col items-center gap-5 p-5">
          <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-400">
            <ShieldAlert size={18} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-[15px] font-semibold font-linear-display text-ink">Access denied</h1>
            <p className="text-[13px] text-ink-subtle leading-relaxed">
              You do not have the required permissions to access this page. Please contact your administrator if you believe this is an error.
            </p>
          </div>
          <Button onClick={() => navigate('/dashboard')} variant="secondary" size="sm" className="w-full">
            Back to dashboard
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default Unauthorized;
