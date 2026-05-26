import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, Key, Mail, User } from 'lucide-react';

const LoginRegister = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('USER');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xc = rect.width / 2;
    const yc = rect.height / 2;
    const angleX = (yc - y) / 12;
    const angleY = (x - xc) / 12;
    card.style.transform = `perspective(1000px) rotateX(${angleX}deg) rotateY(${angleY}deg) scale3d(1.02, 1.02, 1.02)`;
  };

  const handleMouseLeave = (e) => {
    const card = e.currentTarget;
    card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      if (isLogin) {
        await login(email, password);
        navigate('/');
      } else {
        await register(name, email, password, role);
        setSuccess('Registration successful! Please login.');
        setIsLogin(true);
        setName('');
        setPassword('');
      }
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data) {
        // Validation map or ErrorResponse structure
        if (typeof err.response.data === 'object' && !err.response.data.message) {
          const map = err.response.data;
          setError(Object.values(map).join(', '));
        } else {
          setError(err.response.data.message || 'Authentication failed');
        }
      } else {
        setError('Connection error. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 72px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      background: 'transparent' /* video shows through from App.jsx */
    }}>
      <div className="liquid-glass tilt-card fade-in animate-fade-rise"
           onMouseMove={handleMouseMove}
           onMouseLeave={handleMouseLeave}
           style={{
             width: '100%',
             maxWidth: '460px',
             borderRadius: '24px',
             padding: '44px 40px',
             backdropFilter: 'blur(28px) saturate(160%)',
             WebkitBackdropFilter: 'blur(28px) saturate(160%)',
             background: 'rgba(0, 18, 38, 0.52)',
             border: '1px solid rgba(255,255,255,0.09)',
             boxShadow: '0 32px 80px rgba(0,0,0,0.55), inset 0 1px 1px rgba(255,255,255,0.08)'
           }}>
          <div className="tilt-child-3d" style={{ textAlign: 'center', marginBottom: '32px' }}>
            <h2 style={{
              fontFamily: "'Instrument Serif', serif",
              fontSize: '34px', fontWeight: '400',
              marginBottom: '10px',
              letterSpacing: '-0.5px',
              background: 'linear-gradient(to right, #ffffff, rgba(168,85,247,0.9))',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontFamily: "'Inter', sans-serif" }}>
              {isLogin ? 'Prepare for your interviews today.' : 'Join and start solving code challenges.'}
            </p>
          </div>

        {error && (
          <div style={{ padding: '12px', background: 'rgba(244, 63, 94, 0.12)', border: '1px solid var(--error)', color: 'var(--error)', borderRadius: '8px', fontSize: '13px', marginBottom: '20px', fontWeight: '500' }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid var(--success)', color: 'var(--success)', borderRadius: '8px', fontSize: '13px', marginBottom: '20px', fontWeight: '500' }}>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="input-group">
              <label className="input-label"><User size={13} style={{ marginRight: '4px' }} /> Full Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="Sumith Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="input-group">
            <label className="input-label"><Mail size={13} style={{ marginRight: '4px' }} /> Email Address</label>
            <input
              type="email"
              className="input-field"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group" style={{ marginBottom: '24px' }}>
            <label className="input-label"><Key size={13} style={{ marginRight: '4px' }} /> Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {!isLogin && (
            <div className="input-group" style={{ marginBottom: '24px' }}>
              <label className="input-label">Desired Role</label>
              <select 
                className="input-field" 
                value={role} 
                onChange={(e) => setRole(e.target.value)}
                style={{ appearance: 'none', background: 'var(--bg-secondary) url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E") no-repeat right 12px center', backgroundSize: '16px' }}
              >
                <option value="USER">Standard User (Practice Platform)</option>
                <option value="ADMIN">System Administrator (Problem Creator)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="liquid-glass animate-fade-rise-delay-2"
            style={{
              width: '100%', padding: '13px',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
              fontFamily: "'Inter', sans-serif", fontSize: '14px', fontWeight: '600',
              color: '#ffffff', cursor: 'pointer',
              borderRadius: '12px', border: 'none',
              background: 'linear-gradient(135deg, rgba(79,70,229,0.7), rgba(168,85,247,0.6))',
              backdropFilter: 'blur(4px)',
              transition: 'all 0.2s cubic-bezier(0.4,0,0.2,1)',
              marginTop: '4px'
            }}
            onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.15)'}
            onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
            disabled={submitting}
          >
            {submitting ? 'Please wait...' : isLogin ? (
              <><LogIn size={16} /> Sign In</>
            ) : (
              <><UserPlus size={16} /> Create Account</>
            )}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          {isLogin ? (
            <>
              Don't have an account?{' '}
              <span 
                style={{ color: 'var(--border-focus)', cursor: 'pointer', fontWeight: '600' }}
                onClick={() => { setIsLogin(false); setError(''); }}
              >
                Sign up
              </span>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <span 
                style={{ color: 'var(--border-focus)', cursor: 'pointer', fontWeight: '600' }}
                onClick={() => { setIsLogin(true); setError(''); }}
              >
                Sign in
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginRegister;
