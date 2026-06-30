import React from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { Card, Badge, Button } from '../../components/UI.jsx';
import { User, Shield, Phone, GraduationCap, Building2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
          Profile Settings
        </h1>
        <p className="text-[13px] text-ink-subtle">Review your registration details and academic records</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Left Card: Summary Avatar */}
        <Card className="flex flex-col items-center justify-between text-center p-5">
          <div className="flex flex-col items-center gap-3">
            <div className="w-16 h-16 rounded-full border border-primary/30 bg-surface-2 flex items-center justify-center font-bold font-linear-display text-primary text-2xl uppercase">
              {user.name?.[0]}
            </div>
            <div>
              <h2 className="text-[16px] font-semibold font-linear-display text-ink leading-tight">{user.name}</h2>
              <p className="text-[11px] text-ink-tertiary font-linear-mono mt-0.5">{user.reg_no}</p>
            </div>
            <div className="flex gap-1.5 flex-wrap justify-center mt-1">
              <Badge variant={user.role === 'head' ? 'info' : 'muted'}>
                {user.role}
              </Badge>
              <Badge variant="muted">
                Year {user.year}
              </Badge>
            </div>
          </div>

          <Button onClick={handleLogout} variant="danger" size="xs" className="w-full mt-6">
            <LogOut size={13} />
            Sign Out
          </Button>
        </Card>

        {/* Right Card: Full Details */}
        <Card className="md:col-span-2 space-y-4 p-5">
          <h3 className="text-[13px] font-medium text-ink-subtle border-b border-hairline pb-2">
            Academic & contact info
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Registration ID</span>
              <span className="text-[13px] font-medium text-ink flex items-center gap-1.5">
                <User size={14} className="text-ink-tertiary" />
                {user.reg_no}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Department</span>
              <span className="text-[13px] font-medium text-ink flex items-center gap-1.5">
                <Building2 size={14} className="text-ink-tertiary" />
                {user.department}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Year of Study</span>
              <span className="text-[13px] font-medium text-ink flex items-center gap-1.5">
                <GraduationCap size={14} className="text-ink-tertiary" />
                {user.year}st Year
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Gender Status</span>
              <span className="text-[13px] font-medium text-ink">
                {user.gender || 'Not specified'}
              </span>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-ink-subtle font-linear-mono block">Registered Phone Number</span>
              <span className="text-[13px] font-medium text-ink flex items-center gap-1.5">
                <Phone size={14} className="text-ink-tertiary" />
                {user.phone || 'Not specified'}
              </span>
            </div>

          </div>
        </Card>

      </div>

    </div>
  );
};

export default Profile;
