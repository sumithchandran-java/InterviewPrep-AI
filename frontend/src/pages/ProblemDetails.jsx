import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Play, Send, RefreshCw, ChevronLeft, Calendar, Award } from 'lucide-react';
import Loader from '../components/Loader';

const STAGES = [
  "Spinning up safe process JVM...",
  "Writing code file to workspace sandbox...",
  "Compiling Solution.java with javac...",
  "Linking test cases to runner class...",
  "Executing compiled class in process runner...",
  "Collecting console stdout/stderr and metrics...",
  "Verifying results and constraints..."
];

const ProblemDetails = () => {
  const { id } = useParams();
  const [problem, setProblem] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('java');
  const [submissionHistory, setSubmissionHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('description'); // description | history
  
  // Console execution state
  const [running, setRunning] = useState(false);
  const [consoleResult, setConsoleResult] = useState(null);
  const [showConsole, setShowConsole] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchProblemDetails();
    fetchHistory();
  }, [id]);

  const fetchProblemDetails = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/problems/${id}`);
      setProblem(res.data);
      setCode(res.data.defaultCodeJava);
    } catch (err) {
      console.error(err);
      alert("Failed to load problem details");
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`/api/submissions/problem/${id}`);
      setSubmissionHistory(res.data);
    } catch (err) {
      console.error("Failed to load submission history", err);
    }
  };

  const handleRunOrSubmit = async (isSubmit) => {
    setRunning(true);
    setShowConsole(true);
    setConsoleResult(null);
    setStageIndex(0);

    const stageInterval = setInterval(() => {
      setStageIndex(prev => {
        if (prev < STAGES.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 450);

    try {
      const res = await axios.post('/api/submissions', {
        problemId: problem.id,
        code,
        language
      });
      clearInterval(stageInterval);
      setConsoleResult(res.data);
      if (isSubmit) {
        fetchHistory(); // refresh history list
      }
    } catch (err) {
      clearInterval(stageInterval);
      console.error(err);
      setConsoleResult({
        status: 'RUNTIME_ERROR',
        errorMessage: err.response?.data?.message || 'Failed to communicate with execution sandbox.'
      });
    } finally {
      setRunning(false);
    }
  };

  if (loading) {
    return <Loader message="Loading workspace environment..." />;
  }

  // Parse examples json if possible
  let examplesParsed = [];
  try {
    if (problem?.examples) {
      examplesParsed = JSON.parse(problem.examples);
    }
  } catch (e) {
    // fallback
  }

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr',
      height: 'calc(100vh - 70px)',
      background: '#090d16'
    }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
        height: '100%',
        overflow: 'hidden'
      }}>
        
        {/* Left Side: Problem Spec & History */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid var(--border-color)',
          height: '100%',
          overflow: 'hidden',
          background: 'var(--bg-secondary)'
        }}>
          {/* Header toolbar */}
          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifySelf: 'start', justifyContent: 'space-between' }}>
            <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => navigate('/problems')}>
              <ChevronLeft size={14} /> Back
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                className={`btn ${activeTab === 'description' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '4px 12px', fontSize: '12px', borderRadius: '4px' }}
                onClick={() => setActiveTab('description')}
              >
                Description
              </button>
              <button 
                className={`btn ${activeTab === 'history' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '4px 12px', fontSize: '12px', borderRadius: '4px' }}
                onClick={() => setActiveTab('history')}
              >
                Submissions ({submissionHistory.length})
              </button>
            </div>
          </div>

          {/* Tab contents */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
            {activeTab === 'description' ? (
              <div className="fade-in">
                <h2 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '12px' }}>{problem.title}</h2>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
                  <span className={`badge badge-${problem.difficulty.toLowerCase()}`}>{problem.difficulty}</span>
                  <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>{problem.category}</span>
                  {problem.companies?.split(',').map((comp, i) => (
                    <span key={i} style={{ fontSize: '10px', background: 'rgba(255,255,255,0.04)', padding: '4px 8px', borderRadius: '4px', color: 'var(--text-secondary)' }}>{comp}</span>
                  ))}
                </div>

                {/* Problem Description */}
                <div style={{ fontSize: '14px', lineHeight: '1.7', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', marginBottom: '24px' }}>
                  {problem.description}
                </div>

                {/* Examples */}
                {examplesParsed.length > 0 && (
                  <div style={{ marginBottom: '24px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '12px' }}>Examples</h3>
                    {examplesParsed.map((ex, i) => (
                      <div key={i} style={{ padding: '14px', background: 'var(--bg-tertiary)', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '12px', fontSize: '13px' }}>
                        <div style={{ marginBottom: '4px' }}><strong style={{ color: 'var(--text-secondary)' }}>Input:</strong> <code>{ex.input}</code></div>
                        <div style={{ marginBottom: '4px' }}><strong style={{ color: 'var(--text-secondary)' }}>Output:</strong> <code>{ex.output}</code></div>
                        {ex.explanation && <div><strong style={{ color: 'var(--text-secondary)' }}>Explanation:</strong> <span style={{ color: 'var(--text-secondary)' }}>{ex.explanation}</span></div>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Constraints */}
                {problem.constraints && (
                  <div style={{ marginBottom: '24px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '8px' }}>Constraints</h3>
                    <ul style={{ paddingLeft: '20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {problem.constraints.split('\n').map((con, i) => (
                        <li key={i} style={{ marginBottom: '6px' }}><code>{con}</code></li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              // Submission History list
              <div className="fade-in">
                <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>Submission History</h3>
                {submissionHistory.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    You haven't submitted any solutions for this problem yet.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {submissionHistory.map((sub) => (
                      <div key={sub.id} style={{
                        padding: '16px',
                        background: 'var(--bg-tertiary)',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        justifySelf: 'start',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <span className="badge" style={{
                              background: sub.status === 'ACCEPTED' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.12)',
                              color: sub.status === 'ACCEPTED' ? 'var(--success)' : 'var(--error)'
                            }}>
                              {sub.status.replace('_', ' ')}
                            </span>
                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                              {sub.executionTimeMs} ms
                            </span>
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Calendar size={11} /> {new Date(sub.submittedAt).toLocaleDateString()} at {new Date(sub.submittedAt).toLocaleTimeString()}
                          </div>
                        </div>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                          {sub.passedTestCases}/{sub.totalTestCases} Test cases
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Code Editor Pane */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden',
          position: 'relative'
        }}>
          {/* Editor Header controls */}
          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifySelf: 'start', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-secondary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <select className="input-field" value={language} onChange={(e) => setLanguage(e.target.value)} style={{ padding: '6px 12px', fontSize: '12px', width: '120px' }}>
                <option value="java">Java (17)</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '8px 16px', fontSize: '12px' }}
                disabled={running}
                onClick={() => handleRunOrSubmit(false)}
              >
                <Play size={14} /> Run Code
              </button>
              <button 
                className="btn btn-primary" 
                style={{ padding: '8px 16px', fontSize: '12px' }}
                disabled={running}
                onClick={() => handleRunOrSubmit(true)}
              >
                <Send size={14} /> Submit
              </button>
            </div>
          </div>

          {/* Monaco Editor Container */}
          <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
            <Editor
              height="100%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value || '')}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: 'on',
                automaticLayout: true,
                padding: { top: 12 }
              }}
            />
          </div>

          {/* Expandable Results Console Drawer */}
          {showConsole && (
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '240px',
              background: 'var(--bg-secondary)',
              borderTop: '2px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              zIndex: 10
            }}>
              {/* Drawer Header */}
              <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifySelf: 'start', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)' }}>TESTCASE EXECUTION CONSOLE</span>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '2px 8px', fontSize: '10px' }}
                  onClick={() => setShowConsole(false)}
                >
                  Close
                </button>
              </div>

              {/* Drawer Content */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px', fontFamily: 'JetBrains Mono, monospace' }}>
                {running ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <RefreshCw className="animate-spin" size={14} style={{ animation: 'spin 1.5s linear infinite', marginRight: '8px' }} />
                      <span>Sandbox: <strong>{STAGES[stageIndex]}</strong></span>
                    </div>
                    <div className="progress-bar-container">
                      <div 
                        className="progress-bar-fill" 
                        style={{ width: `${((stageIndex + 1) / STAGES.length) * 100}%` }}
                      />
                    </div>
                  </div>
                ) : consoleResult ? (
                  <div className="fade-in">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                      <span className="badge" style={{
                        padding: '6px 14px',
                        fontSize: '13px',
                        background: consoleResult.status === 'ACCEPTED' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
                        color: consoleResult.status === 'ACCEPTED' ? 'var(--success)' : 'var(--error)'
                      }}>
                        {consoleResult.status.replace('_', ' ')}
                      </span>
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Runtime: <strong>{consoleResult.executionTimeMs || 0} ms</strong>
                      </span>
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Passed testcases: <strong>{consoleResult.passedTestCases}/{consoleResult.totalTestCases}</strong>
                      </span>
                    </div>

                    {/* Compile error box */}
                    {consoleResult.status === 'COMPILE_ERROR' && (
                      <pre style={{
                        padding: '12px',
                        background: 'rgba(244, 63, 94, 0.05)',
                        border: '1px solid rgba(244, 63, 94, 0.2)',
                        borderRadius: '6px',
                        fontSize: '12px',
                        color: 'var(--error)',
                        overflowX: 'auto',
                        whiteSpace: 'pre-wrap'
                      }}>{consoleResult.errorMessage}</pre>
                    )}

                    {/* Runtime error box */}
                    {consoleResult.status === 'RUNTIME_ERROR' && (
                      <pre style={{
                        padding: '12px',
                        background: 'rgba(244, 63, 94, 0.05)',
                        border: '1px solid rgba(244, 63, 94, 0.2)',
                        borderRadius: '6px',
                        fontSize: '12px',
                        color: 'var(--error)',
                        overflowX: 'auto',
                        whiteSpace: 'pre-wrap'
                      }}>{consoleResult.errorMessage}</pre>
                    )}

                    {/* Wrong Answer details */}
                    {consoleResult.status === 'WRONG_ANSWER' && (
                      <div style={{
                        padding: '12px',
                        background: 'rgba(245, 158, 11, 0.05)',
                        border: '1px solid rgba(245, 158, 11, 0.2)',
                        borderRadius: '6px',
                        fontSize: '13px',
                        color: 'var(--medium)'
                      }}>
                        <strong>Details:</strong>
                        <div style={{ marginTop: '4px', whiteSpace: 'pre-wrap' }}>{consoleResult.errorMessage}</div>
                      </div>
                    )}

                    {/* Success details */}
                    {consoleResult.status === 'ACCEPTED' && (
                      <div style={{
                        padding: '12px',
                        background: 'rgba(16, 185, 129, 0.05)',
                        border: '1px solid rgba(16, 185, 129, 0.2)',
                        borderRadius: '6px',
                        fontSize: '13px',
                        color: 'var(--success)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        <Award size={16} /> All test cases passed successfully! Spaced repetition updated.
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                    Click Run Code or Submit to view results.
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default ProblemDetails;
