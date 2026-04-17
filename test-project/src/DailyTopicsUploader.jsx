import React, { useState } from 'react';

const DailyTopicsUploader = ({ onGenerateQuestions, isGenerating }) => {
  const [topics, setTopics] = useState('');

  const generateQuestions = () => {
    if (!topics.trim()) return;
    onGenerateQuestions(topics);
  };

  return (
    <div className="document-uploader">
      <h2>📅 Daily Topics Quiz</h2>
      <p style={{ color: '#666', marginBottom: '20px', lineHeight: '1.5' }}>
        List what you learned today to instantly generate a custom knowledge check.
      </p>
      
      <div className="upload-section" style={{ border: 'none', background: 'transparent', padding: '0' }}>
        <label>Your Topics / Concepts</label>
        <textarea 
          placeholder="e.g. React hooks, Express JS middleware, how Docker containers work..." 
          value={topics} 
          onChange={(e) => setTopics(e.target.value)}
          rows={5}
          style={{ 
             width: '100%', 
             padding: '15px', 
             borderRadius: '12px', 
             border: '1px solid #ccc', 
             marginTop: '8px', 
             resize: 'vertical',
             fontSize: '1rem',
             fontFamily: 'inherit'
          }}
        />
      </div>
      
      <button 
        className="generate-btn" 
        onClick={generateQuestions} 
        disabled={!topics.trim() || isGenerating}
      >
        {isGenerating ? 'Generating Quiz...' : 'Quiz Me on These Topics!'}
      </button>
    </div>
  );
};

export default DailyTopicsUploader;
