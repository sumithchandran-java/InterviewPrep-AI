import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Activity, BookOpen, Trophy, Sparkles, User, LogOut, ShieldAlert, Award, Bell } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import ProblemsList from './pages/ProblemsList';
import ProblemDetails from './pages/ProblemDetails';
import AiInterview from './pages/AiInterview';
import Contests from './pages/Contests';
import Leaderboard from './pages/Leaderboard';
import AdminPanel from './pages/AdminPanel';
import LoginRegister from './pages/LoginRegister';
import LoaderShowcase from './pages/LoaderShowcase';
import axios from 'axios';
import Stomp from 'stompjs';
import SockJS from 'sockjs-client';
import { API_BASE } from './context/AuthContext';

// Route protection component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

// Admin route protection component
const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
};

const App = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Real-time notification counters
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notificationsList, setNotificationsList] = useState([]);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [animateBell, setAnimateBell] = useState(false);

  // Fetch initial notifications
  useEffect(() => {
    if (user) {
      axios.get('/api/notifications')
        .then(res => {
          setNotificationsList(res.data);
          setUnreadNotifications(res.data.filter(n => !n.isRead).length);
        })
        .catch(err => console.error("Error loading alerts", err));
    }
  }, [user]);

  // Connect to user-specific STOMP websocket for real-time alerts
  useEffect(() => {
    let stompClient = null;
    if (user) {
      const socket = new SockJS(`${API_BASE}/ws`);
      stompClient = Stomp.over(socket);
      stompClient.debug = null; // Quiet console log

      stompClient.connect({}, () => {
        // Subscribe to user queue (mapped automatically by Spring Security principal)
        stompClient.subscribe(`/user/queue/notifications`, (message) => {
          const newAlert = JSON.parse(message.body);
          setNotificationsList(prev => [newAlert, ...prev]);
          setUnreadNotifications(prev => prev + 1);
          setAnimateBell(true);
          setTimeout(() => setAnimateBell(false), 800);
        });

        // Subscribe to global online count
        stompClient.subscribe(`/topic/online-count`, (message) => {
          const count = parseInt(message.body, 10);
          if (!isNaN(count)) {
            setOnlineCount(count);
          }
        });
      }, (err) => {
        console.error("Socket alerts failed to connect", err);
      });
    }

    return () => {
      if (stompClient && stompClient.connected) {
        stompClient.disconnect();
      }
    };
  }, [user]);

  const handleMarkNotificationsRead = async () => {
    if (unreadNotifications === 0) {
      setShowNotificationsDropdown(!showNotificationsDropdown);
      return;
    }
    try {
      await axios.post('/api/notifications/read-all');
      setUnreadNotifications(0);
      setNotificationsList(prev => prev.map(n => ({ ...n, isRead: true })));
      setShowNotificationsDropdown(!showNotificationsDropdown);
    } catch (e) {
      console.error(e);
    }
  };

  const activeClass = (path) => location.pathname === path ? 'active' : '';

  return (
    <div>
      {/* ── Cinematic Fullscreen Video Background ──────────────── */}
      <video
        className="video-bg"
        autoPlay
        loop
        muted
        playsInline
        src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260314_131748_f2ca2a28-fed7-44c8-b9a9-bd9acdd5ec31.mp4"
      />
      <div className="video-overlay" />
      {user && (
        <nav className="nav-bar">
          {/* Platform Logo — Instrument Serif */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }} onClick={() => navigate('/')}>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #4f46e5, #a855f7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 18px rgba(79, 70, 229, 0.5)'
            }}>
              <Sparkles size={16} color="#fff" />
            </div>
            <span style={{
              fontFamily: "'Instrument Serif', serif",
              fontWeight: '400',
              fontSize: '22px',
              letterSpacing: '-0.5px',
              color: '#ffffff'
            }}>
              InterviewPrep<sup style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', verticalAlign: 'super' }}>®</sup>
              <span style={{ color: 'rgba(168, 85, 247, 0.9)' }}>.AI</span>
            </span>
          </div>

          {/* Nav links */}
          <div className="nav-links">
            <Link to="/" className={`nav-item ${activeClass('/')}`} style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px', letterSpacing: '0.01em' }}><Activity size={14} /> Dashboard</Link>
            <Link to="/problems" className={`nav-item ${activeClass('/problems')}`} style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px' }}><BookOpen size={14} /> Coding Problems</Link>
            <Link to="/contests" className={`nav-item ${activeClass('/contests')}`} style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px' }}><Trophy size={14} /> Contests</Link>
            <Link to="/interview" className={`nav-item ${activeClass('/interview')}`} style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px' }}><Sparkles size={14} /> Mock Interview</Link>
            <Link to="/leaderboard" className={`nav-item ${activeClass('/leaderboard')}`} style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px' }}><Award size={14} /> Leaderboard</Link>
            {user.role === 'ADMIN' && (
              <Link to="/admin" className={`nav-item ${activeClass('/admin')}`} style={{ color: 'var(--accent)', fontFamily: "'Inter', sans-serif", fontSize: '13px' }}>
                <ShieldAlert size={14} /> Admin Panel
              </Link>
            )}
          </div>

          {/* User profile dropdown and alerts */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', position: 'relative' }}>
            
            {/* Live Online Users indicator — liquid glass pill */}
            <div className="liquid-glass" style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              fontSize: '11px', fontFamily: "'Inter', sans-serif",
              fontWeight: '500', letterSpacing: '0.04em',
              color: 'rgba(255,255,255,0.75)',
              padding: '5px 12px', borderRadius: '9999px',
            }}>
              <span className="online-dot pulse"></span>
              <span>{onlineCount} online</span>
            </div>

            {/* Real-time notification Bell */}
            <div style={{ position: 'relative', cursor: 'pointer' }} onClick={handleMarkNotificationsRead}>
              <Bell size={18} className={animateBell ? "bell-ring" : ""} style={{ color: unreadNotifications > 0 ? 'var(--warning)' : 'var(--text-secondary)' }} />
              {unreadNotifications > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  background: 'var(--error)',
                  color: '#fff',
                  borderRadius: '50%',
                  width: '14px',
                  height: '14px',
                  fontSize: '9px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '700'
                }}>
                  {unreadNotifications}
                </span>
              )}

              {/* Notifications Dropdown Panel */}
              {showNotificationsDropdown && (
                <div className="glass-panel" style={{
                  position: 'absolute',
                  right: 0,
                  top: '30px',
                  width: '300px',
                  maxHeight: '350px',
                  overflowY: 'auto',
                  zIndex: 200,
                  padding: '16px',
                  boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: 'var(--text-primary)' }}>System Notifications</h4>
                  {notificationsList.length === 0 ? (
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No alerts logged yet.</span>
                  ) : (
                    notificationsList.map(n => (
                      <div key={n.id} style={{
                        padding: '10px',
                        background: n.isRead ? 'rgba(255,255,255,0.01)' : 'rgba(99, 102, 241, 0.05)',
                        borderLeft: `3px solid ${n.type === 'REVISION' ? 'var(--border-focus)' : n.type === 'CONTEST' ? 'var(--warning)' : 'var(--success)'}`,
                        borderRadius: '0 6px 6px 0',
                        fontSize: '11px',
                        color: 'var(--text-secondary)'
                      }}>
                        {n.message}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Profile email */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}>
                <User size={14} />
              </div>
              <span style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text-secondary)' }}>{user.name}</span>
            </div>

            {/* Logout button — liquid glass */}
            <button
              className="liquid-glass"
              style={{
                padding: '7px 16px',
                display: 'flex', alignItems: 'center', gap: '6px',
                fontSize: '12px', fontFamily: "'Inter', sans-serif",
                fontWeight: '500', color: 'rgba(255,255,255,0.85)',
                borderRadius: '9999px', cursor: 'pointer',
                transition: 'all 0.2s', background: 'none', border: 'none'
              }}
              onMouseEnter={e => e.currentTarget.style.color = '#fff'}
              onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.85)'}
              onClick={() => { logout(); navigate('/login'); }}
            >
              <LogOut size={13} /> Log out
            </button>
          </div>
        </nav>
      )}

      {/* Route Switch boards */}
      <Routes>
        <Route path="/login" element={<LoginRegister />} />
        <Route path="/loading" element={<LoaderShowcase />} />
        
        <Route path="/" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/problems" element={
          <ProtectedRoute>
            <ProblemsList />
          </ProtectedRoute>
        } />
        
        <Route path="/problem/:id" element={
          <ProtectedRoute>
            <ProblemDetails />
          </ProtectedRoute>
        } />
        
        <Route path="/interview" element={
          <ProtectedRoute>
            <AiInterview />
          </ProtectedRoute>
        } />
        
        <Route path="/contests" element={
          <ProtectedRoute>
            <Contests />
          </ProtectedRoute>
        } />
        
        <Route path="/leaderboard" element={
          <ProtectedRoute>
            <Leaderboard />
          </ProtectedRoute>
        } />
        
        <Route path="/admin" element={
          <AdminRoute>
            <AdminPanel />
          </AdminRoute>
        } />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
};

export default App;
