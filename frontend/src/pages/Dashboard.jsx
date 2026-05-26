import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Award, CheckCircle, RefreshCw, Flame, Calendar, BookOpen, AlertTriangle, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Stomp from 'stompjs';
import SockJS from 'sockjs-client';
import { API_BASE } from '../context/AuthContext';
import Loader from '../components/Loader';

const Dashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [revisions, setRevisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveActivities, setLiveActivities] = useState([]);
  const navigate = useNavigate();

  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xc = rect.width / 2;
    const yc = rect.height / 2;
    const angleX = (yc - y) / 14;
    const angleY = (x - xc) / 14;
    card.style.transform = `perspective(1000px) rotateX(${angleX}deg) rotateY(${angleY}deg) scale3d(1.01, 1.01, 1.01)`;
  };

  const handleMouseLeave = (e) => {
    const card = e.currentTarget;
    card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
  };

  useEffect(() => {
    const socket = new SockJS(`${API_BASE}/ws`);
    const stompClient = Stomp.over(socket);
    stompClient.debug = null;

    stompClient.connect({}, () => {
      stompClient.subscribe('/topic/activity', (message) => {
        const activity = JSON.parse(message.body);
        setLiveActivities(prev => [activity, ...prev].slice(0, 8));
      });
    }, (err) => {
      console.error("Dashboard activities socket error", err);
    });

    return () => {
      if (stompClient && stompClient.connected) {
        stompClient.disconnect();
      }
    };
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [analyticsRes, revisionRes] = await Promise.all([
        axios.get('/api/analytics'),
        axios.get('/api/revision')
      ]);
      setAnalytics(analyticsRes.data);
      setRevisions(revisionRes.data);
    } catch (err) {
      console.error("Error loading dashboard data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRevision = async (reminderId) => {
    try {
      await axios.post(`/api/revision/${reminderId}/complete`);
      // Reload reminders and analytics
      fetchDashboardData();
    } catch (err) {
      console.error("Failed to complete revision", err);
    }
  };

  if (loading) {
    return <Loader message="Analyzing performance..." />;
  }

  // Generate calendar days for heatmap
  const getHeatmapData = () => {
    const days = [];
    const today = new Date();
    // Generate last 150 days
    for (let i = 149; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      // Match with database calendar counts
      const match = analytics?.submissionCalendar?.find(item => item.date === dateStr);
      days.push({
        date: dateStr,
        count: match ? match.count : 0,
        dayOfWeek: date.getDay()
      });
    }
    return days;
  };

  const heatmapDays = getHeatmapData();

  // Color mapper for heatmap cells
  const getCellColor = (count) => {
    if (count === 0) return 'rgba(255,255,255,0.03)';
    if (count <= 2) return 'rgba(99, 102, 241, 0.2)';
    if (count <= 5) return 'rgba(99, 102, 241, 0.5)';
    if (count <= 8) return 'rgba(99, 102, 241, 0.8)';
    return '#6366f1';
  };

  return (
    <div className="dashboard-layout fade-in">
      {/* Left Column: Metrics, Heatmap, Weak Topics */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Readiness Index Banner */}
        <div className="glass-panel glow-border-card tilt-card" 
             onMouseMove={handleMouseMove}
             onMouseLeave={handleMouseLeave}
             style={{ padding: 0 }}>
          <div className="glow-border-inner" style={{
            background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px',
            padding: '24px'
          }}>
            <div className="tilt-child-3d">
              <h1 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px' }}>Mock Interview Readiness</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '480px' }}>
                Your Readiness Score integrates coding accuracy, problem counts, consistency, and simulated AI grading feedback. Let's close those knowledge gaps!
              </p>
            </div>
            <div className="tilt-child-3d" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                width: '90px',
                height: '90px',
                borderRadius: '50%',
                background: `conic-gradient(#6366f1 ${analytics?.readinessScore * 3.6}deg, var(--bg-tertiary) 0deg)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                boxShadow: '0 0 20px rgba(99, 102, 241, 0.2)'
              }}>
                <div style={{
                  width: '74px',
                  height: '74px',
                  borderRadius: '50%',
                  background: 'var(--bg-secondary)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)' }}>{analytics?.readinessScore}</span>
                  <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Index</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Core Stats Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
          <div className="glass-panel tilt-card" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="tilt-child-3d" style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center', color: 'var(--success)' }}>
              <CheckCircle size={24} />
            </div>
            <div className="tilt-child-3d">
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>Problems Solved</span>
              <h3 style={{ fontSize: '22px', fontWeight: '700' }}>{analytics?.problemsSolved}</h3>
            </div>
          </div>
          <div className="glass-panel tilt-card" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="tilt-child-3d" style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center', color: '#6366f1' }}>
              <Award size={24} />
            </div>
            <div className="tilt-child-3d">
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>Submission Accuracy</span>
              <h3 style={{ fontSize: '22px', fontWeight: '700' }}>{analytics?.accuracyRate.toFixed(1)}%</h3>
            </div>
          </div>
          <div className="glass-panel tilt-card" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="tilt-child-3d" style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center', color: 'var(--medium)' }}>
              <Flame size={24} />
            </div>
            <div className="tilt-child-3d">
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>Total Submissions</span>
              <h3 style={{ fontSize: '22px', fontWeight: '700' }}>{analytics?.totalSubmissions}</h3>
            </div>
          </div>
        </div>

        {/* Heatmap Grid Calendar */}
        <div className="glass-panel tilt-card" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={16} /> Submission Activity
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Last 150 Days</span>
          </div>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '3px',
            background: 'rgba(255,255,255,0.03)',
            padding: '16px',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.06)',
            justifyContent: 'flex-start'
          }}>
            {heatmapDays.map((day, idx) => (
              <div 
                key={idx} 
                title={`${day.date}: ${day.count} submissions`}
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '2px',
                  background: getCellColor(day.count),
                  cursor: 'pointer',
                  transition: 'transform 0.1s'
                }}
                onMouseEnter={(e) => e.target.style.transform = 'scale(1.3)'}
                onMouseLeave={(e) => e.target.style.transform = 'scale(1.0)'}
              />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px', fontSize: '11px', color: 'var(--text-secondary)', alignItems: 'center' }}>
            <span>Less</span>
            <div style={{ width: '10px', height: '10px', background: 'rgba(255,255,255,0.03)', borderRadius: '2px' }} />
            <div style={{ width: '10px', height: '10px', background: 'rgba(99, 102, 241, 0.3)', borderRadius: '2px' }} />
            <div style={{ width: '10px', height: '10px', background: 'rgba(99, 102, 241, 0.6)', borderRadius: '2px' }} />
            <div style={{ width: '10px', height: '10px', background: '#6366f1', borderRadius: '2px' }} />
            <span>More</span>
          </div>
        </div>

        {/* Dynamic Weak Topic Recommender */}
        <div className="glass-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <AlertTriangle size={18} style={{ color: 'var(--medium)' }} />
            <h3 style={{ fontSize: '16px', fontWeight: '600' }}>AI-Detected Weak DSA Areas</h3>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
            {analytics?.weakTopics?.slice(0, 3).map((topic, i) => (
              <span key={i} className="badge" style={{ background: 'rgba(244, 63, 94, 0.12)', color: 'var(--error)', padding: '6px 12px', border: '1px solid rgba(244, 63, 94, 0.15)' }}>
                {topic.replace('_', ' ')}
              </span>
            ))}
          </div>

          <h4 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '12px' }}>Recommended Practice Problems:</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {analytics?.recommendations?.map((prob) => (
              <div 
                key={prob.id} 
                className="glass-panel" 
                style={{ 
                  padding: '16px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  background: 'rgba(255,255,255,0.01)',
                  cursor: 'pointer'
                }}
                onClick={() => navigate(`/problem/${prob.id}`)}
              >
                <div>
                  <h5 style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px' }}>{prob.title}</h5>
                  <span className="badge" style={{ fontSize: '9px', background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>{prob.category}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className={`badge badge-${prob.difficulty.toLowerCase()}`}>{prob.difficulty}</span>
                  <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                    <Play size={12} /> Solve
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Right Column: Revision Scheduling & Contest Alerts */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Spaced Repetition Panel */}
        <div className="glass-panel tilt-card" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} style={{ height: 'fit-content' }}>
          <div className="tilt-child-3d" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <BookOpen size={18} style={{ color: 'var(--border-focus)' }} />
            <h3 style={{ fontSize: '16px', fontWeight: '600' }}>Revision Reminders (Spaced Repetition)</h3>
          </div>

          {revisions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-secondary)', fontSize: '13px' }}>
              No pending revisions! Reminders appear automatically as you solve problems.
            </div>
          ) : (
            <div className="activity-feed-container">
              {revisions.map((rev) => {
                const isOverdue = new Date(rev.nextRevisionDate) < new Date();
                return (
                  <div key={rev.id} style={{
                    padding: '14px',
                    borderRadius: '8px',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', justifySelf: 'start', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span 
                        style={{ fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                        onClick={() => navigate(`/problem/${rev.problemId}`)}
                      >
                        {rev.problemTitle}
                      </span>
                      {isOverdue && (
                        <span className="badge" style={{ fontSize: '9px', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)' }}>
                          Overdue
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-secondary)' }}>
                      <span>Due: {new Date(rev.nextRevisionDate).toLocaleDateString()}</span>
                      <button 
                        className="btn btn-primary" 
                        style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px' }}
                        onClick={() => handleCompleteRevision(rev.id)}
                      >
                        Revised
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Global Solve Activity Feed */}
        <div className="glass-panel tilt-card" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} style={{ height: 'fit-content' }}>
          <div className="tilt-child-3d" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Award size={18} style={{ color: 'var(--success)' }} />
            <h3 style={{ fontSize: '16px', fontWeight: '600' }}>Global Live Activity</h3>
            <div className="online-dot pulse" style={{ marginLeft: 'auto', width: '6px', height: '6px' }} />
          </div>

          {liveActivities.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-secondary)', fontSize: '13px' }}>
              Waiting for solved activity... Try solving a problem to see it here!
            </div>
          ) : (
            <div className="activity-feed-container">
              {liveActivities.map((act, index) => (
                <div key={index} className="activity-item fade-in" style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{act.username}</span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                        {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>solved</span>
                      <strong 
                        style={{ color: '#fff', cursor: 'pointer', textDecoration: 'underline' }}
                        onClick={() => navigate(`/problem/${act.problemId}`)}
                      >
                        {act.problemTitle}
                      </strong>
                      <span className={`badge badge-${act.difficulty.toLowerCase()}`} style={{ fontSize: '8px', padding: '2px 6px' }}>
                        {act.difficulty}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Mock Session Launcher */}
        <div className="glass-panel glow-border-card tilt-card" 
             onMouseMove={handleMouseMove}
             onMouseLeave={handleMouseLeave}
             style={{ padding: 0 }}>
          <div className="glow-border-inner" style={{
            background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.04) 0%, rgba(79, 70, 229, 0.04) 100%)',
            padding: '24px'
          }}>
            <h3 className="tilt-child-3d" style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>Mock Interview Preparation</h3>
            <p className="tilt-child-3d" style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '16px' }}>
              Simulate a real-time interview in OOP, Java Core, DBMS, OS, or Computer Networks. Get instant AI grading and reviews.
            </p>
            <button className="btn btn-primary tilt-child-3d" style={{ width: '100%' }} onClick={() => navigate('/interview')}>
              Start AI Mock Interview
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
