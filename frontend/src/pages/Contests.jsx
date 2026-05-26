import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Calendar, Users, Trophy, ChevronRight, Play, AlertCircle, RefreshCw, Send } from 'lucide-react';
import Stomp from 'stompjs';
import SockJS from 'sockjs-client';
import { useNavigate } from 'react-router-dom';
import Loader from '../components/Loader';
import { API_BASE } from '../context/AuthContext';

const Contests = () => {
  const [contests, setContests] = useState([]);
  const [activeContest, setActiveContest] = useState(null); // when entered
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [timeLeft, setTimeLeft] = useState('');
  
  const stompClientRef = useRef(null);
  const { user } = useAuth();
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
    fetchContests();
  }, []);

  // Scroll to bottom of chat messages on updates
  useEffect(() => {
    const box = document.getElementById('chat-messages-box');
    if (box) {
      box.scrollTop = box.scrollHeight;
    }
  }, [chatMessages]);

  // Handle WebSocket updates when entering a contest
  useEffect(() => {
    if (activeContest) {
      // Fetch chat history
      axios.get(`/api/contests/${activeContest.id}/chat/history`)
        .then(res => setChatMessages(res.data))
        .catch(err => console.error("Error loading chat history", err));

      const socket = new SockJS(`${API_BASE}/ws`);
      const client = Stomp.over(socket);
      client.debug = null;

      client.connect({}, () => {
        // Subscribe to live leaderboard broadcasts for this contest
        client.subscribe(`/topic/contests/${activeContest.id}/leaderboard`, (message) => {
          const updatedBoard = JSON.parse(message.body);
          setLeaderboard(updatedBoard);
        });

        // Subscribe to live chat messages
        client.subscribe(`/topic/contests/${activeContest.id}/chat`, (message) => {
          const chatMsg = JSON.parse(message.body);
          setChatMessages(prev => [...prev, chatMsg]);
        });
      }, (err) => {
        console.error("WebSocket connection error", err);
      });

      stompClientRef.current = client;
    }

    return () => {
      if (stompClientRef.current && stompClientRef.current.connected) {
        stompClientRef.current.disconnect();
      }
    };
  }, [activeContest]);

  // Active Contest Countdown Timer ticking
  useEffect(() => {
    if (!activeContest) return;

    const calculateTimeLeft = () => {
      const now = new Date();
      const end = new Date(activeContest.endTime);
      const diff = end - now;

      if (diff <= 0) {
        setTimeLeft('Contest Ended');
        return;
      }

      const hrs = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);

      const formatted = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      setTimeLeft(formatted);
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(interval);
  }, [activeContest]);

  const handleSendChatMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !stompClientRef.current || !stompClientRef.current.connected) return;

    stompClientRef.current.send(
      `/app/chat/${activeContest.id}`,
      {},
      JSON.stringify({
        username: user.name,
        message: chatInput.trim()
      })
    );
    setChatInput('');
  };

  const fetchContests = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/contests');
      setContests(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (contestId, e) => {
    e.stopPropagation();
    setRegistering(true);
    try {
      await axios.post(`/api/contests/${contestId}/register`);
      fetchContests();
      alert("Registered successfully! Good luck!");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Registration failed");
    } finally {
      setRegistering(false);
    }
  };

  const handleEnterContest = async (contest) => {
    setActiveContest(contest);
    // Fetch initial leaderboard
    try {
      const res = await axios.get(`/api/contests/${contest.id}/leaderboard`);
      setLeaderboard(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <Loader message="Retrieving code contests..." />;
  }

  return (
    <div className="grid-container fade-in" style={{ gridTemplateColumns: '1fr' }}>
      
      {/* 1. Normal View: Contest List */}
      {!activeContest ? (
        <div className="glass-panel" style={{ padding: '30px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px' }}>Coding Contests</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '32px' }}>
            Compete in real-time. Code solutions, climb the leaderboard, and claim your rank position.
          </p>

          {contests.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              No scheduled contests available. Admin users can create contests via the Admin Panel.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {contests.map((contest) => {
                const now = new Date();
                const start = new Date(contest.startTime);
                const end = new Date(contest.endTime);
                const isActive = now >= start && now <= end;
                const isUpcoming = now < start;
                const isPast = now > end;

                return (
                  <div key={contest.id} className="glass-panel tilt-card" 
                       onMouseMove={handleMouseMove}
                       onMouseLeave={handleMouseLeave}
                       style={{
                         display: 'flex',
                         flexWrap: 'wrap',
                         justifyContent: 'space-between',
                         alignItems: 'center',
                         gap: '20px',
                         border: `1px solid ${isActive ? 'rgba(16, 185, 129, 0.2)' : 'var(--border-color)'}`
                       }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '700' }}>{contest.title}</h3>
                        {isActive && <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)' }}>Active</span>}
                        {isUpcoming && <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.15)', color: 'var(--warning)' }}>Upcoming</span>}
                        {isPast && <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>Ended</span>}
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '12px', maxWidth: '600px' }}>
                        {contest.description}
                      </p>
                      <div style={{ display: 'flex', gap: '20px', fontSize: '12px', color: 'var(--text-muted)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={13} /> {start.toLocaleString()} - {end.toLocaleTimeString()} ({contest.durationMinutes} mins)
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Users size={13} /> {contest.participantCount} registered
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                      {contest.isRegistered ? (
                        isActive ? (
                          <button className="btn btn-primary" onClick={() => handleEnterContest(contest)}>
                            Enter Contest <ChevronRight size={14} />
                          </button>
                        ) : isUpcoming ? (
                          <button className="btn btn-secondary" disabled>
                            Registered
                          </button>
                        ) : (
                          <button className="btn btn-secondary" onClick={() => handleEnterContest(contest)}>
                            View Results
                          </button>
                        )
                      ) : (
                        !isPast ? (
                          <button className="btn btn-primary" onClick={(e) => handleRegister(contest.id, e)} disabled={registering}>
                            Register
                          </button>
                        ) : (
                          <button className="btn btn-secondary" onClick={() => handleEnterContest(contest)}>
                            View Leaderboard
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        // 2. Active Contest Dashboard / Arena View
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
          
          {/* Header Row */}
          <div className="glass-panel" style={{ display: 'flex', justifySelf: 'start', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
            <div>
              <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', marginBottom: '12px' }} onClick={() => setActiveContest(null)}>
                Leave Arena
              </button>
              <h2 style={{ fontSize: '22px', fontWeight: '800' }}>{activeContest.title}</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{activeContest.description}</p>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              {/* Countdown Timer */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Time Remaining</span>
                <span style={{ fontSize: '20px', fontWeight: '800', fontFamily: 'JetBrains Mono, monospace', color: timeLeft === 'Contest Ended' ? 'var(--error)' : 'var(--warning)' }}>
                  {timeLeft}
                </span>
              </div>
              
              {/* Live Socket indicator */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '6px', color: 'var(--success)', fontSize: '12px', fontWeight: '600' }}>
                <div className="online-dot pulse" style={{ width: '8px', height: '8px' }} />
                Live WebSocket Sync
              </div>
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr',
            gap: '24px'
          }} className="dashboard-layout">
            
            {/* Problem listings */}
            <div className="glass-panel">
              <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>Contest Problems</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {activeContest.problems?.map((prob, idx) => (
                  <div key={prob.id} className="glass-panel" style={{
                    padding: '16px',
                    display: 'flex',
                    justifySelf: 'start',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'rgba(255,255,255,0.01)'
                  }}>
                    <div>
                      <h4 style={{ fontWeight: '700', fontSize: '14px', marginBottom: '4px' }}>
                        {idx + 1}. {prob.title}
                      </h4>
                      <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', fontSize: '9px' }}>{prob.category}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <span className={`badge badge-${prob.difficulty.toLowerCase()}`}>{prob.difficulty}</span>
                      <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => navigate(`/problem/${prob.id}`)}>
                        <Play size={12} /> Solve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Side: Leaderboard & Chat Stack */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Live Leaderboard */}
              <div className="glass-panel">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Trophy size={18} style={{ color: 'var(--warning)' }} />
                  <h3 style={{ fontSize: '16px', fontWeight: '700' }}>Live Leaderboard</h3>
                </div>

                {leaderboard.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    No submissions yet. Be the first to solve!
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {leaderboard.map((entry, idx) => (
                      <div key={idx} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 16px',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: idx === 0 ? 'rgba(245,158,11,0.2)' : idx === 1 ? 'rgba(148,163,184,0.2)' : 'var(--bg-tertiary)',
                            color: idx === 0 ? 'var(--warning)' : 'var(--text-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontWeight: '700'
                          }}>
                            {entry.rank || (idx + 1)}
                          </span>
                          <span style={{ fontSize: '14px', fontWeight: '600' }}>{entry.username}</span>
                        </div>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--primary)' }}>
                          {entry.score} pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Arena Chat */}
              <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={18} style={{ color: 'var(--border-focus)' }} /> Arena Chat
                </h3>
                
                <div className="chat-container">
                  <div className="chat-messages" id="chat-messages-box">
                    {chatMessages.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)', fontSize: '12px' }}>
                        Welcome to the chat arena! Type strategy or banter.
                      </div>
                    ) : (
                      chatMessages.map((msg, index) => {
                        const isSelf = msg.username === user.name;
                        return (
                          <div 
                            key={index} 
                            className={`chat-message ${isSelf ? 'chat-message-self' : 'chat-message-other'}`}
                          >
                            <div style={{ fontWeight: '700', fontSize: '10px', marginBottom: '2px', color: isSelf ? 'var(--accent)' : '#a855f7' }}>
                              {msg.username}
                            </div>
                            <div style={{ wordBreak: 'break-word' }}>{msg.message}</div>
                            <div className="chat-meta">
                              <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                  
                  <form onSubmit={handleSendChatMessage} className="chat-input-form">
                    <input 
                      type="text" 
                      placeholder="Type a message..." 
                      className="chat-input-field"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                    />
                    <button type="submit" className="chat-send-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Send size={12} />
                    </button>
                  </form>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};

export default Contests;
