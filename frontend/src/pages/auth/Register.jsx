import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { Button, Input, Card } from '../../components/UI.jsx';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    reg_no: '',
    password: '',
    name: '',
    year: 1,
    department: '',
    phone: '',
    gender: 'Male',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'year' ? parseInt(value, 10) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { reg_no, password, name, department, phone, gender } = formData;
    if (!reg_no || !password || !name || !department || !phone || !gender) {
      setError('All fields are required');
      return;
    }
    try {
      setError('');
      setLoading(true);
      await register(formData);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed. Please check input parameters.');
    } finally {
      setLoading(false);
    }
  };

  const selectClass = 'h-9 bg-surface-1 border border-hairline rounded-md text-ink text-sm px-3 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed w-full';

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
      <div className="w-full max-w-sm my-6">

        {/* Brand */}
        <div className="flex flex-col items-center mb-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="w-10 h-10 rounded-lg bg-primary border border-primary/30 flex items-center justify-center font-semibold text-on-primary text-lg mb-4">M</div>
          <h1 className="text-xl font-semibold tracking-tight font-linear-display text-ink mb-1">Create your account</h1>
          <p className="text-[13px] text-ink-subtle">Join the club management system</p>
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
              name="reg_no"
              placeholder="e.g. STUDENT001"
              value={formData.reg_no}
              onChange={handleChange}
              disabled={loading}
              required
            />

            <Input
              label="Full Name"
              name="name"
              placeholder="e.g. Jane Doe"
              value={formData.name}
              onChange={handleChange}
              disabled={loading}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-ink-subtle">Year</label>
                <select
                  name="year"
                  value={formData.year}
                  onChange={handleChange}
                  className={selectClass}
                  disabled={loading}
                >
                  <option value={1}>1st Year</option>
                  <option value={2}>2nd Year</option>
                  <option value={3}>3rd Year</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-ink-subtle">Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className={selectClass}
                  disabled={loading}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <Input
              label="Department"
              name="department"
              placeholder="e.g. Computer Science"
              value={formData.department}
              onChange={handleChange}
              disabled={loading}
              required
            />

            <Input
              label="Phone Number"
              name="phone"
              placeholder="e.g. 9876543210"
              value={formData.phone}
              onChange={handleChange}
              disabled={loading}
              required
            />

            <Input
              label="Password"
              name="password"
              type="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              disabled={loading}
              required
            />

            <Button
              type="submit"
              className="w-full"
              loading={loading}
            >
              Create account
            </Button>
          </form>
        </Card>

        {/* Footer */}
        <div className="mt-5 text-center text-[13px] text-ink-subtle">
          <span>Already have an account? </span>
          <Link to="/login" className="text-primary hover:text-primary-hover font-medium">
            Sign in
          </Link>
        </div>

      </div>
    </div>
  );
};

export default Register;
