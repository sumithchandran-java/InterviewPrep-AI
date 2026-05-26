import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Award, BookOpen, ChevronRight, Play, AlertCircle, RefreshCw, Send, Check } from 'lucide-react';

const AiInterview = () => {
  // Navigation states: 'select' | 'interview' | 'feedback'
  const [step, setStep] = useState('select');
  const [category, setCategory] = useState('JAVA');
  const [question, setQuestion] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [evalResult, setEvalResult] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await axios.get('/api/interview/history');
      setHistory(res.data);
    } catch (err) {
      console.error("Failed to load interview history", err);
    }
  };

  const startSession = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/interview/question?category=${category}`);
      setQuestion(res.data);
      setUserAnswer('');
      setStep('interview');
    } catch (err) {
      console.error(err);
      alert("Failed to load question. Make sure your seeder ran successfully.");
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (userAnswer.trim().length < 10) {
      alert("Please write a more detailed response (at least 10 characters).");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post('/api/interview/answer', {
        questionId: question.id,
        userAnswer
      });
      setEvalResult(res.data);
      setStep('feedback');
      fetchHistory(); // refresh historical list
    } catch (err) {
      console.error(err);
      alert("Evaluation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid-container fade-in" style={{ gridTemplateColumns: '1fr' }}>
      
      {/* 1. Selection Step */}
      {step === 'select' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px', background: 'linear-gradient(to right, #6366f1, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              AI Mock Interview Prep
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '500px', margin: '0 auto 32px' }}>
              Select a technical subject area below to begin a simulated coding interview session. Each attempt is graded on core concepts, architectures, and details.
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '16px',
              maxWidth: '800px',
              margin: '0 auto 32px'
            }}>
              {[
                { id: 'JAVA', name: 'Java Core', desc: 'Garbage Collection, JVM, Collections' },
                { id: 'OOP', name: 'OOP Principles', desc: 'Pillars, Interfaces, Polymorphism' },
                { id: 'DBMS', name: 'DBMS & SQL', desc: 'Transactions, Normalization, Joins' },
                { id: 'OS', name: 'Operating Systems', desc: 'Threads, Paging, Deadlocks' },
                { id: 'NETWORKS', name: 'Computer Networks', desc: 'TCP/IP, DNS, HTTPS flows' }
              ].map((topic) => (
                <div 
                  key={topic.id}
                  onClick={() => setCategory(topic.id)}
                  style={{
                    padding: '20px',
                    borderRadius: '12px',
                    background: category === topic.id ? 'rgba(99, 102, 241, 0.1)' : 'var(--bg-secondary)',
                    border: `1px solid ${category === topic.id ? 'var(--primary)' : 'var(--border-color)'}`,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    textAlign: 'left'
                  }}
                >
                  <h4 style={{ fontWeight: '700', fontSize: '14px', marginBottom: '6px' }}>{topic.name}</h4>
                  <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{topic.desc}</p>
                </div>
              ))}
            </div>

            <button className="btn btn-primary" style={{ padding: '12px 32px' }} onClick={startSession} disabled={loading}>
              {loading ? 'Setting up session...' : <><Play size={16} /> Start Mock Session</>}
            </button>
          </div>

          {/* Historical Attempts Table */}
          {history.length > 0 && (
            <div className="glass-panel" style={{ padding: '30px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>Past Interview Attempts</h3>
              <div style={{ overflowX: 'auto' }}>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Question</th>
                      <th>Category</th>
                      <th>Score</th>
                      <th>Attempt Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h) => (
                      <tr key={h.id}>
                        <td style={{ maxWidth: '400px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: '500' }}>
                          {h.questionText}
                        </td>
                        <td>
                          <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
                            {h.category}
                          </span>
                        </td>
                        <td>
                          <span className="badge" style={{
                            background: h.score >= 80 ? 'rgba(16, 185, 129, 0.15)' : h.score >= 50 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                            color: h.score >= 80 ? 'var(--success)' : h.score >= 50 ? 'var(--medium)' : 'var(--error)'
                          }}>{h.score} / 100</span>
                        </td>
                        <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {new Date(h.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Active Session Step */}
      {step === 'interview' && question && (
        <div className="glass-panel fade-in" style={{ padding: '40px' }}>
          <div style={{ display: 'flex', justifySelf: 'start', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <span className="badge" style={{ background: 'rgba(99, 102, 241, 0.15)', color: 'var(--border-focus)', padding: '6px 12px' }}>
              {question.category} • {question.topic}
            </span>
            <span className={`badge badge-${question.difficulty.toLowerCase()}`}>
              {question.difficulty}
            </span>
          </div>

          <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '24px', lineHeight: '1.5' }}>
            {question.questionText}
          </h3>

          <div className="input-group" style={{ marginBottom: '24px' }}>
            <label className="input-label" style={{ fontSize: '13px', fontWeight: '600' }}>Your Response Answer:</label>
            <textarea
              className="input-field"
              placeholder="Type your detailed explanation here. Try to cover key classes, variables, database locks, complexity parameters, or whatever is technical and architectural."
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              style={{ minHeight: '220px', resize: 'vertical', lineHeight: '1.6', fontFamily: 'inherit' }}
            />
          </div>

          <div style={{ display: 'flex', justifySelf: 'start', justifyContent: 'space-between', alignItems: 'center' }}>
            <button className="btn btn-secondary" onClick={() => setStep('select')} disabled={loading}>
              Quit Session
            </button>
            <button className="btn btn-primary" onClick={submitAnswer} disabled={loading || userAnswer.trim().length === 0}>
              {loading ? (
                <>
                  <RefreshCw className="animate-spin" size={14} style={{ animation: 'spin 1s linear infinite' }} /> Grading response...
                </>
              ) : (
                <><Send size={14} /> Submit Response</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* 3. Feedback Results Step */}
      {step === 'feedback' && evalResult && (
        <div className="glass-panel fade-in" style={{ padding: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifySelf: 'start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px', marginBottom: '32px', borderBottom: '1px solid var(--border-color)', paddingBottom: '24px' }}>
            <div>
              <h2 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '4px' }}>AI Grade Sheet</h2>
              <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>{evalResult.category}</span>
            </div>
            
            {/* Score Ring indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                padding: '12px 24px',
                borderRadius: '10px',
                background: evalResult.score >= 80 ? 'rgba(16, 185, 129, 0.1)' : evalResult.score >= 50 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                border: `1px solid ${evalResult.score >= 80 ? 'var(--success)' : evalResult.score >= 50 ? 'var(--warning)' : 'var(--error)'}`,
                textAlign: 'center'
              }}>
                <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', fontWeight: '600' }}>Score Rating</span>
                <span style={{ fontSize: '28px', fontWeight: '800', color: evalResult.score >= 80 ? 'var(--success)' : evalResult.score >= 50 ? 'var(--warning)' : 'var(--error)' }}>
                  {evalResult.score} / 100
                </span>
              </div>
            </div>
          </div>

          {/* AI Feedback review markdown block */}
          <div style={{
            fontSize: '14px',
            lineHeight: '1.7',
            background: 'var(--bg-secondary)',
            padding: '24px',
            borderRadius: '10px',
            border: '1px solid var(--border-color)',
            marginBottom: '32px',
            whiteSpace: 'pre-wrap'
          }}>
            {evalResult.aiFeedback}
          </div>

          {/* Collapsible reference model answer */}
          <div className="glass-panel" style={{ background: 'rgba(255,255,255,0.01)', marginBottom: '32px', padding: '20px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '8px', color: 'var(--text-secondary)' }}>Model Core Concepts Reference:</h4>
            <div style={{ fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap', color: 'var(--text-muted)' }}>
              {evalResult.modelAnswer}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => setStep('select')}>
              Back to Topics
            </button>
            <button className="btn btn-primary" onClick={startSession}>
              Next Question <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default AiInterview;
