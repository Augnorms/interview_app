import React, { useState } from 'react';

const DocumentUploader = ({ onGenerateQuestions, isGenerating }) => {
  const [cvContent, setCvContent] = useState('');
  const [jobContent, setJobContent] = useState('');
  const [preview, setPreview] = useState('');

  const handleCvUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (file.type !== 'text/plain' && !file.name.endsWith('.txt')) {
      alert('⚠️ Currently, only plain text (.txt) files are supported for AI extraction. PDFs and Word Documents contain binary data that the AI cannot read in this browser environment. Please convert to a .txt file and try again.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setCvContent(reader.result);
      updatePreview();
    };
    reader.readAsText(file);
  };

  const handleJobDescUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (file.type !== 'text/plain' && !file.name.endsWith('.txt')) {
      alert('⚠️ Currently, only plain text (.txt) files are supported for AI extraction. PDFs and Word Documents contain binary data that the AI cannot read in this browser environment. Please convert to a .txt file and try again.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setJobContent(reader.result);
      updatePreview();
    };
    reader.readAsText(file);
  };

  const updatePreview = () => {
    setPreview(`
      📄 CV Content Preview:
      ${cvContent.length > 200 ? cvContent.slice(0, 200) + '...' : cvContent}
      
      📄 Job Description Preview:
      ${jobContent.length > 200 ? jobContent.slice(0, 200) + '...' : jobContent}
    `);
  };

  const generateQuestions = () => {
    if (!cvContent || !jobContent) return;
    onGenerateQuestions(cvContent, jobContent);
  };

  return (
    <div className="document-uploader">
      <h2>📄 Custom Document Questions</h2>
      <p style={{ color: '#666', marginBottom: '20px', lineHeight: '1.5' }}>
        Tailor your interview by uploading your CV and Job Description.
      </p>
      
      <div className="upload-section">
        <label>Upload CV (.txt plain text only)</label>
        <input type="file" accept=".txt" onChange={handleCvUpload} />
      </div>
      
      <div className="upload-section">
        <label>Upload Job Description (.txt plain text only)</label>
        <input type="file" accept=".txt" onChange={handleJobDescUpload} />
      </div>
      
      <button 
        className="generate-btn" 
        onClick={generateQuestions} 
        disabled={!cvContent || !jobContent || isGenerating}
      >
        {isGenerating ? 'Analyzing Documents & Generating...' : 'Generate Custom Interview Questions'}
      </button>
    </div>
  );
};

export default DocumentUploader;