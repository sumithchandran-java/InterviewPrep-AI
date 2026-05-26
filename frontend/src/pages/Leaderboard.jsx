import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trophy, Award, Target, HelpCircle, RefreshCw } from 'lucide-react';

const Leaderboard = () => {
  const [board, setBoard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/analytics/leaderboard');
      setBoard(res.data);
    } catch (err) {
      console.error("Error loading global rankings", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 70px)', color: 'var(--text-secondary)' }}>
        <RefreshCw className="animate-spin" size={24} style={{ animation: 'spin 1s linear infinite' }} />
        <span style={{ marginLeft: '12px' }}>Compiling leaderboard rankings...</span>
      </div>
    );
  }

  return (
    <div className="grid-container fade-in" style={{ gridTemplateColumns: '1fr', maxWidth: '1000px' }}>
      <div className="glass-panel" style={{ padding: '30px' }}>
        
        {/* Header section */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)' }}>
            <Trophy size={26} />
          </div>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: '800' }}>Global Standings</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Rankings are calculated based on your mock interview readiness score index.</p>
          </div>
        </div>

        {/* Podiums for Top 3 */}
        {board.length > 0 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-end',
            gap: '20px',
            marginBottom: '40px',
            flexWrap: 'wrap',
            padding: '20px'
          }}>
            {/* 2nd place */}
            {board[1] && (
              <div className="glass-panel" style={{
                width: '180px',
                height: '180px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '20px',
                border: '1px solid rgba(255,255,255,0.05)',
                order: 1
              }}>
                <span className="badge" style={{ background: 'rgba(148,163,184,0.15)', color: '#94a3b8', fontSize: '10px', marginBottom: '8px' }}>2nd Place</span>
                <h4 style={{ fontWeight: '700', fontSize: '14px', marginBottom: '4px', textAlign: 'center' }}>{board[1].name}</h4>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>{board[1].problemsSolved} Solved</span>
                <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)' }}>{board[1].readinessScore}</span>
              </div>
            )}

            {/* 1st place */}
            {board[0] && (
              <div className="glass-panel" style={{
                width: '200px',
                height: '210px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '20px',
                border: '1px solid rgba(245,158,11,0.25)',
                boxShadow: '0 0 30px rgba(245,158,11,0.1)',
                order: 2
              }}>
                <span className="badge" style={{ background: 'rgba(245,158,11,0.15)', color: 'var(--warning)', fontSize: '11px', marginBottom: '8px' }}>Champion</span>
                <h4 style={{ fontWeight: '800', fontSize: '16px', marginBottom: '4px', textAlign: 'center', color: '#fff' }}>{board[0].name}</h4>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>{board[0].problemsSolved} Solved</span>
                <span style={{ fontSize: '28px', fontWeight: '800', color: 'var(--warning)' }}>{board[0].readinessScore}</span>
              </div>
            )}

            {/* 3rd place */}
            {board[2] && (
              <div className="glass-panel" style={{
                width: '180px',
                height: '160px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '20px',
                border: '1px solid rgba(255,255,255,0.05)',
                order: 3
              }}>
                <span className="badge" style={{ background: 'rgba(180,83,9,0.15)', color: '#b45309', fontSize: '10px', marginBottom: '8px' }}>3rd Place</span>
                <h4 style={{ fontWeight: '700', fontSize: '14px', marginBottom: '4px', textAlign: 'center' }}>{board[2].name}</h4>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>{board[2].problemsSolved} Solved</span>
                <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)' }}>{board[2].readinessScore}</span>
              </div>
            )}
          </div>
        )}

        {/* Global Standings Table Grid */}
        <div style={{ overflowX: 'auto' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>Rank</th>
                <th>User Name</th>
                <th>Problems Solved</th>
                <th>Accuracy Rate</th>
                <th style={{ textAlign: 'right' }}>Readiness Score</th>
              </tr>
            </thead>
            <tbody>
              {board.map((entry, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: '700' }}>
                    {idx + 1}
                  </td>
                  <td style={{ fontWeight: '600' }}>{entry.name}</td>
                  <td>
                    <span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
                      <Award size={12} /> {entry.problemsSolved} Solved
                    </span>
                  </td>
                  <td>
                    <span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
                      <Target size={12} /> {entry.accuracyRate.toFixed(1)}%
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: '800', color: idx === 0 ? 'var(--warning)' : 'var(--text-primary)', fontSize: '15px' }}>
                    {entry.readinessScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
};

export default Leaderboard;
