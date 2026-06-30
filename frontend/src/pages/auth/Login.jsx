import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { Button, Input, Card } from '../../components/UI.jsx';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [regNo, setRegNo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!regNo || !password) {
      setError('Please enter both registration number and password');
      return;
    }
    try {
      setError('');
      setLoading(true);
      await login(regNo, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
      <div className="w-full max-w-sm">

        {/* Brand */}
        <div className="flex flex-col items-center mb-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="w-10 h-10 rounded-lg bg-primary border border-primary/30 flex items-center justify-center font-semibold text-on-primary text-lg mb-4">M</div>
          <h1 className="text-xl font-semibold tracking-tight font-linear-display text-ink mb-1">Sign in to MCC Clubs</h1>
          <p className="text-[13px] text-ink-subtle">Enter your credentials to continue</p>
        </div>

        {/* Form Card */}
        <Card className="animate-in fade-in slide-in-from-bottom-6 duration-400">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-500/8 border border-red-500/15 rounded-md text-[13px] text-red-400 font-medium">
                {error}
              </div>
            )}

            <Input
              label="Registration Number"
              placeholder="e.g. STUDENT001"
              value={regNo}
              onChange={(e) => setRegNo(e.target.value)}
              disabled={loading}
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />

            <Button
              type="submit"
              className="w-full"
              loading={loading}
            >
              Sign in
            </Button>
          </form>
        </Card>

        {/* Footer */}
        <div className="mt-5 text-center text-[13px] text-ink-subtle">
          <span>Don't have an account? </span>
          <Link to="/register" className="text-primary hover:text-primary-hover font-medium">
            Register
          </Link>
        </div>

      </div>
    </div>
  );
};

export default Login;
