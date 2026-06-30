import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card } from '../components/UI.jsx';
import { HelpCircle } from 'lucide-react';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
      <div className="w-full max-w-sm text-center">
        <Card className="flex flex-col items-center gap-5 p-5">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <HelpCircle size={18} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold font-linear-display text-primary tracking-tighter">404</h1>
            <h2 className="text-[15px] font-semibold font-linear-display text-ink">Page not found</h2>
            <p className="text-[13px] text-ink-subtle leading-relaxed">
              The page you are looking for does not exist or has been moved.
            </p>
          </div>
          <Button onClick={() => navigate('/dashboard')} variant="primary" size="sm" className="w-full">
            Back to dashboard
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default NotFound;
