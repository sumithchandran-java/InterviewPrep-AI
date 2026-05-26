import React, { useState } from 'react';
import axios from 'axios';
import { PlusCircle, Info, Code, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminPanel = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState('EASY');
  const [category, setCategory] = useState('ARRAYS');
  const [tags, setTags] = useState('');
  const [constraints, setConstraints] = useState('');
  const [examples, setExamples] = useState('');
  const [defaultCodeJava, setDefaultCodeJava] = useState('');
  const [testCases, setTestCases] = useState('');
  const [testRunnerJava, setTestRunnerJava] = useState('');
  const [companies, setCompanies] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  const handlePreFillTemplate = () => {
    // Fills starter templates to make it easier for admin
    setDefaultCodeJava(
      "public class Solution {\n" +
      "    public int yourMethodName(int parameter) {\n" +
      "        // Write solution\n" +
      "        return 0;\n" +
      "    }\n" +
      "}"
    );

    setExamples(
      "[\n" +
      "  {\n" +
      "    \"input\": \"parameter = 5\",\n" +
      "    \"output\": \"25\",\n" +
      "    \"explanation\": \"Explain why 5 returns 25 here.\"\n" +
      "  }\n" +
      "]"
    );

    setTestCases(
      "[\n" +
      "  {\n" +
      "    \"input\": \"5\",\n" +
      "    \"expected\": \"25\"\n" +
      "  }\n" +
      "]"
    );

    setTestRunnerJava(
      "public class Main {\n" +
      "    public static void main(String[] args) {\n" +
      "        Solution solver = new Solution();\n" +
      "        \n" +
      "        int r1 = solver.yourMethodName(5);\n" +
      "        if (r1 != 25) {\n" +
      "            System.out.println(\"FAILURE\");\n" +
      "            System.out.println(\"FAILED_CASE 0/1\");\n" +
      "            System.out.println(\"MESSAGE Test Case 1 Failed: expected 25, got \" + r1);\n" +
      "            System.exit(0);\n" +
      "        }\n" +
      "        \n" +
      "        System.out.println(\"SUCCESS\");\n" +
      "    }\n" +
      "}"
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post('/api/problems', {
        title,
        description,
        difficulty,
        category,
        tags,
        constraints,
        examples,
        defaultCodeJava,
        testCases,
        testRunnerJava,
        companies
      });
      alert("Coding problem published successfully!");
      navigate('/problems');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to create problem. Make sure fields are valid.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid-container fade-in" style={{ gridTemplateColumns: '1fr', maxWidth: '900px' }}>
      <div className="glass-panel" style={{ padding: '30px' }}>
        
        <div style={{ display: 'flex', justifySelf: 'start', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: '800' }}>Admin Problem Management</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Publish a new coding problem with starter templates and validation runners.</p>
          </div>
          <button type="button" className="btn btn-secondary" style={{ fontSize: '12px' }} onClick={handlePreFillTemplate}>
            Load Starter Sandbox Template
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div className="input-group">
              <label className="input-label">Problem Title</label>
              <input type="text" className="input-field" placeholder="Two Sum" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="input-group">
              <label className="input-label">Difficulty</label>
              <select className="input-field" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                <option value="EASY">EASY</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HARD">HARD</option>
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Category</label>
              <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="ARRAYS">ARRAYS</option>
                <option value="STRINGS">STRINGS</option>
                <option value="TREES">TREES</option>
                <option value="GRAPHS">GRAPHS</option>
                <option value="DYNAMIC_PROGRAMMING">DYNAMIC PROGRAMMING</option>
              </select>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Problem Description</label>
            <textarea className="input-field" placeholder="Describe the question details here..." value={description} onChange={(e) => setDescription(e.target.value)} style={{ minHeight: '120px' }} required />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label className="input-label">Topic Tags (comma-separated)</label>
              <input type="text" className="input-field" placeholder="array,hashmap" value={tags} onChange={(e) => setTags(e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">Target Companies (comma-separated)</label>
              <input type="text" className="input-field" placeholder="Google,Amazon" value={companies} onChange={(e) => setCompanies(e.target.value)} />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Constraints (one per line)</label>
            <textarea className="input-field" placeholder="1 <= nums.length <= 10^4" value={constraints} onChange={(e) => setConstraints(e.target.value)} style={{ minHeight: '80px' }} />
          </div>

          <div className="input-group">
            <label className="input-label">Examples JSON Array</label>
            <textarea className="input-field" placeholder="[{ 'input': '...', 'output': '...' }]" value={examples} onChange={(e) => setExamples(e.target.value)} style={{ minHeight: '100px', fontFamily: 'monospace' }} />
          </div>

          <div className="input-group">
            <label className="input-label"><Code size={13} /> Boilerplate Code (Java)</label>
            <textarea className="input-field" placeholder="public class Solution { ... }" value={defaultCodeJava} onChange={(e) => setDefaultCodeJava(e.target.value)} style={{ minHeight: '120px', fontFamily: 'monospace' }} required />
          </div>

          <div className="input-group">
            <label className="input-label"><Info size={13} /> Hidden Test Cases (JSON Array for Metrics)</label>
            <textarea className="input-field" placeholder="[{ 'input': '...', 'expected': '...' }]" value={testCases} onChange={(e) => setTestCases(e.target.value)} style={{ minHeight: '100px', fontFamily: 'monospace' }} required />
          </div>

          <div className="input-group">
            <label className="input-label"><Play size={13} /> Custom Process Main.java Test Runner</label>
            <textarea className="input-field" placeholder="public class Main { ... }" value={testRunnerJava} onChange={(e) => setTestRunnerJava(e.target.value)} style={{ minHeight: '160px', fontFamily: 'monospace' }} required />
          </div>

          <button type="submit" className="btn btn-primary" style={{ padding: '12px 32px', width: '100%' }} disabled={submitting}>
            {submitting ? 'Publishing problem...' : <><PlusCircle size={16} /> Publish Challenge</>}
          </button>
        </form>

      </div>
    </div>
  );
};

export default AdminPanel;
