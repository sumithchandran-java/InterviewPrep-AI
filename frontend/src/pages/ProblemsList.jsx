import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Search, ChevronLeft, ChevronRight, Plus, Trash2, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Loader from '../components/Loader';

const ProblemsList = () => {
  const [problems, setProblems] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [category, setCategory] = useState('');
  const [company, setCompany] = useState('');
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';

  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xc = rect.width / 2;
    const yc = rect.height / 2;
    const angleX = (yc - y) / 25; // gentler tilt for large panels
    const angleY = (x - xc) / 25;
    card.style.transform = `perspective(1000px) rotateX(${angleX}deg) rotateY(${angleY}deg) scale3d(1.002, 1.002, 1.002)`;
  };

  const handleMouseLeave = (e) => {
    const card = e.currentTarget;
    card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
  };

  useEffect(() => {
    fetchProblems();
  }, [currentPage, difficulty, category, company]);

  const fetchProblems = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/problems', {
        params: {
          search,
          difficulty,
          category,
          company,
          page: currentPage,
          size: 10
        }
      });
      setProblems(res.data.content);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      console.error("Error loading problems", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(0);
    fetchProblems();
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this coding problem?")) {
      try {
        await axios.delete(`/api/problems/${id}`);
        fetchProblems();
      } catch (err) {
        console.error("Failed to delete problem", err);
        alert("Failed to delete problem");
      }
    }
  };

  return (
    <div className="grid-container fade-in">
      <div className="glass-panel tilt-card" 
           onMouseMove={handleMouseMove}
           onMouseLeave={handleMouseLeave}
           style={{ padding: '30px' }}>
        
        {/* Header Section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: '800' }}>Coding Problems</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Filter and solve popular Data Structures & Algorithms challenges.</p>
          </div>
          {isAdmin && (
            <button className="btn btn-primary" onClick={() => navigate('/admin')}>
              <Plus size={16} /> Add Problem
            </button>
          )}
        </div>

        {/* Filter Controls Row */}
        <form onSubmit={handleSearchSubmit} style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
          marginBottom: '24px',
          background: 'rgba(255,255,255,0.01)',
          padding: '16px',
          borderRadius: '8px',
          border: '1px solid var(--border-color)',
          alignItems: 'end'
        }}>
          {/* Keyword Search */}
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">Search problem</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="input-field"
                placeholder="Two sum, Reverse..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '36px', width: '100%' }}
              />
              <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            </div>
          </div>

          {/* Category Filter */}
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">Category</label>
            <select className="input-field" value={category} onChange={(e) => { setCategory(e.target.value); setCurrentPage(0); }}>
              <option value="">All Categories</option>
              <option value="ARRAYS">Arrays</option>
              <option value="STRINGS">Strings</option>
              <option value="TREES">Trees</option>
              <option value="GRAPHS">Graphs</option>
              <option value="DYNAMIC_PROGRAMMING">Dynamic Programming</option>
            </select>
          </div>

          {/* Difficulty Filter */}
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">Difficulty</label>
            <select className="input-field" value={difficulty} onChange={(e) => { setDifficulty(e.target.value); setCurrentPage(0); }}>
              <option value="">All Difficulties</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>

          {/* Company Filter */}
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">Company Target</label>
            <select className="input-field" value={company} onChange={(e) => { setCompany(e.target.value); setCurrentPage(0); }}>
              <option value="">All Companies</option>
              <option value="Google">Google</option>
              <option value="Amazon">Amazon</option>
              <option value="Microsoft">Microsoft</option>
              <option value="Adobe">Adobe</option>
              <option value="TCS">TCS</option>
              <option value="Infosys">Infosys</option>
            </select>
          </div>

          {/* Apply button */}
          <button type="submit" className="btn btn-secondary" style={{ height: '41px' }}>
            <Filter size={14} /> Filter
          </button>
        </form>

        {/* Problems List Grid */}
        {loading ? (
          <Loader message="Loading curriculum..." />
        ) : problems.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No coding problems match your search criteria. Try removing some filters.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Difficulty</th>
                  <th>Tags & Companies</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {problems.map((prob) => (
                  <tr key={prob.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/problem/${prob.id}`)}>
                    <td style={{ fontWeight: '600' }}>{prob.title}</td>
                    <td>
                      <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
                        {prob.category.toLowerCase().replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${prob.difficulty.toLowerCase()}`}>
                        {prob.difficulty}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {prob.companies?.split(',').slice(0, 3).map((comp, idx) => (
                          <span key={idx} style={{ fontSize: '10px', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px', color: 'var(--text-secondary)' }}>
                            {comp}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                          Solve
                        </button>
                        {isAdmin && (
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '6px 8px', color: 'var(--error)', border: '1px solid rgba(244,63,94,0.1)' }}
                            onClick={(e) => handleDelete(prob.id, e)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Page {currentPage + 1} of {totalPages}
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '8px 12px' }}
                disabled={currentPage === 0}
                onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '8px 12px' }}
                disabled={currentPage === totalPages - 1}
                onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ProblemsList;
