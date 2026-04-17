import { useState, useEffect } from 'react';
import Editor from 'react-simple-code-editor';
import { highlight, languages } from 'prismjs/components/prism-core';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-sql';
import 'prismjs/themes/prism-tomorrow.css';
import { analyzeAnswer } from './feedback';
import { robustParseJSON } from './utils';

const CATEGORIES = [
  {
    id: 'frontend',
    name: 'Frontend',
    icon: '💻',
    technologies: [
      { id: 'react', name: 'React', prism: languages.jsx || languages.javascript, langId: 'jsx' },
      { id: 'vue', name: 'Vue', prism: languages.javascript, langId: 'javascript' }
    ]
  },
  {
    id: 'backend',
    name: 'Backend',
    icon: '🗄️',
    technologies: [
      { id: 'express', name: 'Express (Node)', prism: languages.javascript, langId: 'javascript' },
      { id: 'fastapi', name: 'FastAPI (Python)', prism: languages.python, langId: 'python' }
    ]
  },
  {
    id: 'database',
    name: 'Database',
    icon: '💾',
    technologies: [
      { id: 'mysql', name: 'MySQL Queries', prism: languages.sql || languages.javascript, langId: 'sql' }
    ]
  },
  {
    id: 'algorithms',
    name: 'Algorithms',
    icon: '🧩',
    technologies: [
      { id: 'javascript-algo', name: 'JavaScript', prism: languages.javascript, langId: 'javascript' },
      { id: 'python-algo', name: 'Python', prism: languages.python, langId: 'python' }
    ]
  }
];

function CodingModule({ apiKey, apiProvider, onBack }) {
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);
  const [technology, setTechnology] = useState(CATEGORIES[0].technologies[0]);
  const [code, setCode] = useState('// Your code here...');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const generateCodingQuestion = async () => {
    setIsGenerating(true);
    setFeedback(null);
    try {
      const prompt = `Generate a coding interview challenge for ${activeCategory.name} using ${technology.name}. 

      ### 1. CHALLENGE DESCRIPTION ("question")
      Provide a detailed, practical ${activeCategory.name} problem using ${technology.name}.

      ### 2. STRICT BOILERPLATE RULES ("boilerplate")
      - YOU MUST ONLY PROVIDE A SKELETON/TEMPLATE.
      - **FORBIDDEN**: DO NOT write the solution. DO NOT write business logic.
      - **FORBIDDEN**: DO NOT implement the requested endpoints or functions.
      - The boilerplate must be a "starting point" ONLY.
      - YOU MUST USE THE TEMPLATES BELOW:

      - If React: 
        import React, { useState, useEffect } from "react";
        import axios from "axios";
        const Component = () => {
          // TODO: Implement the logic described in the question
          return (<div></div>);
        };
        export default Component;

      - If Vue:
        <template>
          <!-- TODO: Implement UI -->
        </template>
        <script setup>
        // TODO: Implement Logic
        </script>

      - If Express (Node):
        const express = require('express');
        const router = express.Router();

        // TODO: Implement the endpoints described in the question
        
        module.exports = router;

      - If FastAPI (Python):
        from fastapi import FastAPI
        app = FastAPI()

        # TODO: Implement the endpoints described in the question

      - If Database: Only provide a SQL comment "-- Write your SQL query here".
      - If Algorithms: Provide only the function signature with an empty body.

      ### 3. FORMAT
      Respond ONLY with valid JSON:
      {
        "question": "Problem description",
        "boilerplate": "EMPTY SKELETON ONLY. NO SOLUTION. NO LOGIC.",
        "category": "${activeCategory.name}",
        "keywords": ["tag1", "tag2"]
      }
      
      IMPORTANT: Escape all newlines as \\n and double quotes as \\".`;

      const url = apiProvider === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.together.ai/v1/chat/completions';

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: apiProvider === 'groq' ? 'llama-3.1-8b-instant' : 'meta-llama/Llama-3.1-8B-Instruct-Turbo',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7
        })
      });

      const data = await response.json();
      const obj = robustParseJSON(data.choices[0].message.content, ['question', 'boilerplate', 'category', 'keywords']);
      
      if (obj) {
        setCurrentQuestion(obj);
        setCode(obj.boilerplate || '');
      }
    } catch (err) {
      console.error(err);
      alert("Failed to generate coding question.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmitCode = async () => {
    setIsEvaluating(true);
    try {
      // Modify analyzeAnswer to handle coding context
      const result = await analyzeAnswer(currentQuestion, code, apiKey, apiProvider, true);
      setFeedback(result);
    } catch (err) {
      console.error(err);
      alert("Error grading code.");
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="coding-module">
      <div className="breadcrumb">
        <button onClick={onBack}>← Back to Dashboard</button>
        <span className="badge">Coding Challenge</span>
      </div>

      {!currentQuestion ? (
        <div className="start-area">
          <h2>Ready for a coding challenge?</h2>
          <div className="category-tabs">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                className={`category-tab ${activeCategory.id === cat.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory(cat);
                  setTechnology(cat.technologies[0]);
                }}
              >
                <span className="tab-icon">{cat.icon}</span>
                {cat.name}
              </button>
            ))}
          </div>

          <div className="language-select">
            <label>Select Technology:</label>
            <div className="lang-buttons">
              {activeCategory.technologies.map(tech => (
                <button
                  key={tech.id}
                  className={`lang-btn ${technology.id === tech.id ? 'active' : ''}`}
                  onClick={() => setTechnology(tech)}
                >
                  {tech.name}
                </button>
              ))}
            </div>
          </div>
          <button
            className="start-btn"
            onClick={generateCodingQuestion}
            disabled={isGenerating || !apiKey}
          >
            {isGenerating ? 'Generating...' : 'Start Coding Session'}
          </button>
        </div>
      ) : (
        <div className="coding-workspace">
          <div className="problem-panel">
            <div className="question-header">
              <span className="question-category">{currentQuestion.category}</span>
            </div>
            <h3>{currentQuestion.question}</h3>
            <div className="keywords-hint">
              💡 Focus on: {currentQuestion.keywords?.join(', ')}
            </div>
          </div>

          <div className="editor-container">
            <div className="editor-header">
              <span>{technology.name} Editor</span>
              <button
                className="reset-btn"
                onClick={() => setCode(currentQuestion.boilerplate)}
                title="Reset to boilerplate"
              >
                🔄 Reset
              </button>
            </div>
            <div className="editor-scroller">
              <Editor
                value={code}
                onValueChange={code => setCode(code)}
                highlight={code => highlight(code, technology.prism || languages.javascript, technology.langId)}
                padding={20}
                className="code-editor"
                style={{
                  fontFamily: '"Fira code", "Fira Mono", monospace',
                  fontSize: 14,
                  minHeight: '300px',
                  color: '#75a6f6ff',        // Dark gray text
                  backgroundColor: '#161616ff', // Light gray background
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
              />
            </div>
          </div>

          <div className="button-row">
            {!feedback ? (
              <button
                className="submit-btn"
                onClick={handleSubmitCode}
                disabled={isEvaluating}
              >
                {isEvaluating ? 'Checking Code...' : 'Submit Solution'}
              </button>
            ) : (
              <button className="next-btn" onClick={() => {
                setCurrentQuestion(null);
                setFeedback(null);
              }}>
                Try Another Challenge →
              </button>
            )}
          </div>

          {feedback && (
            <div className="feedback-section">
              <div className={`score-badge ${feedback.score >= 70 ? 'good' : 'needs-work'}`}>
                Code Quality Score: {feedback.score}/100
              </div>
              <div className="feedback-card">
                <h4>📝 Detailed Review</h4>
                <p className="final-feedback">{feedback.finalFeedback}</p>

                <div className="feedback-group positive">
                  <h5>✓ Optimized Areas:</h5>
                  <ul>
                    {feedback.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>

                <div className="feedback-group negative">
                  <h5>✗ Potential Issues:</h5>
                  <ul>
                    {feedback.improvements.map((im, i) => <li key={i}>{im}</li>)}
                  </ul>
                </div>

                {feedback.modelAnswer && (
                  <div className="feedback-group model-answer">
                    <h5>🌟 Optimized Solution:</h5>
                    <pre><code>{feedback.modelAnswer}</code></pre>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CodingModule;
