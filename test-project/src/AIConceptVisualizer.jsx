import React, { useState, useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, ZAxis
} from 'recharts';
import { robustParseJSON } from './utils';
import './AIConceptVisualizer.css';

// Initialize Mermaid
mermaid.initialize({
  startOnLoad: true,
  theme: 'default',
  securityLevel: 'loose',
});

const MermaidRender = ({ chart }) => {
  const ref = useRef(null);

  useEffect(() => {
    if (chart && ref.current) {
      ref.current.innerHTML = chart; // reset content
      ref.current.removeAttribute('data-processed');
      try {
        mermaid.contentLoaded();
      } catch (err) {
        console.error("Mermaid parsing error", err);
      }
    }
  }, [chart]);

  return <div className="mermaid" ref={ref}>{chart}</div>;
};

const AIConceptVisualizer = ({ apiKey, apiProvider, onBack }) => {
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [manifest, setManifest] = useState(null);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);

  const generateVisualization = async () => {
    if (!topic.trim()) return;
    if (!apiKey) {
      setError("Please configure your API Key on the main dashboard first.");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setManifest(null);
    setCurrentStepIdx(0);

    const systemPrompt = `
You are an expert AI teacher that creates dynamic visualizations.
The user wants to learn about: "${topic}".
Create a visual lesson. Return ONLY valid JSON in this exact structure without any markdown code blocks:
{
  "topic": "Title of the concept",
  "diagramType": "mermaid" or "recharts",
  "mermaidCode": "graph TD; A-->B; (ONLY if diagramType is mermaid. Do NOT use unescaped double quotes inside)",
  "rechartsData": [{"name": "Step 1", "value": 10}, {"name": "Step 2", "value": 40}] (ONLY if diagramType is recharts),
  "steps": [
    {
      "title": "Short Title",
      "text": "Detailed explanation of this step. IMPORTANT: You must escape all double quotes within this text using \\\"."
    }
  ]
}
Make sure it has at least 3 steps. Let the explanation be as simple as possible.
`;

    const url = apiProvider === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.together.ai/v1/chat/completions';
    const modelStr = apiProvider === 'groq' ? 'llama-3.1-8b-instant' : 'meta-llama/Llama-3.1-8B-Instruct-Turbo';

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: modelStr,
          messages: [{ role: 'system', content: 'You are a JSON-only visualization AI. Escape all internal double quotes.' }, { role: 'user', content: systemPrompt }],
          temperature: 0.3,
          max_tokens: 1500
        })
      });

      if (!response.ok) {
        throw new Error('Failed to communicate with AI provider API.');
      }

      const data = await response.json();
      const rawContent = data.choices[0].message.content;

      // Use the robust parser instead of standard JSON.parse
      const parsedManifest = robustParseJSON(rawContent, ['topic', 'diagramType', 'mermaidCode', 'rechartsData', 'steps']);
      setManifest(parsedManifest);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error generating visualization. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    if (manifest && currentStepIdx < manifest.steps.length - 1) {
      setCurrentStepIdx(curr => curr + 1);
    }
  };

  const handlePrev = () => {
    if (currentStepIdx > 0) {
      setCurrentStepIdx(curr => curr - 1);
    }
  };

  const renderVisualArea = () => {
    if (!manifest) return null;

    if (manifest.diagramType === 'mermaid' && manifest.mermaidCode) {
      return (
        <div className="mermaid-container">
          <MermaidRender chart={manifest.mermaidCode} />
        </div>
      );
    }

    if (manifest.diagramType === 'recharts' && manifest.rechartsData) {
      // Detect if data looks like scatter or line (check keys)
      // We will do a generic Line chart mapping all numeric keys
      const keys = Object.keys(manifest.rechartsData[0] || {}).filter(k => k !== 'name' && k !== 'x');
      const xKey = Object.keys(manifest.rechartsData[0] || {}).find(k => k === 'name' || k === 'x') || keys[0];

      return (
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={manifest.rechartsData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis dataKey={xKey} stroke="#fff" />
            <YAxis stroke="#fff" />
            <Tooltip contentStyle={{ backgroundColor: '#1e1e2d', border: 'none', borderRadius: '8px', color: '#fff' }} />
            {keys.map((key, i) => (
              <Line key={key} type="monotone" dataKey={key} stroke={i === 0 ? '#818cf8' : '#34d399'} strokeWidth={3} activeDot={{ r: 8 }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      );
    }

    return <div>No Visual Data Provided</div>;
  };

  return (
    <div className="ai-canvas-container">
      <div className="ai-header">
        <button className="back-btn" onClick={onBack}>← Back to Dashboard</button>
        <h2>AI Concept Canvas</h2>
        <div style={{ width: 140 }}></div>
      </div>

      {!manifest && !isLoading && (
        <div className="prompt-box">
          <h3 style={{ margin: 0, fontSize: '1.4rem' }}>What do you want to learn?</h3>
          <p style={{ margin: 0, opacity: 0.7, marginBottom: '10px' }}>Enter a concept, algorithm, or topic (e.g., "Polynomial Regression")</p>
          <input 
            type="text" 
            className="prompt-input" 
            placeholder="e.g. Neural Networks, Dijkstra's Algorithm, Binary Search..."
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && generateVisualization()}
          />
          <button className="generate-btn" onClick={generateVisualization} disabled={!topic.trim()}>
            ✨ Generate Visualization
          </button>
          {error && <div style={{ color: '#f87171', marginTop: '10px' }}>{error}</div>}
        </div>
      )}

      {isLoading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <h3>AI is building your visual lesson...</h3>
          <p style={{ opacity: 0.7 }}>Thinking step-by-step.</p>
        </div>
      )}

      {manifest && !isLoading && (
        <div className="canvas-workspace">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2>{manifest.topic}</h2>
            <button className="back-btn" onClick={() => setManifest(null)}>🔍 Search New Topic</button>
          </div>

          <div className="canvas-split-view">
            {/* Left side: Visualization */}
            <div className="visual-area">
              {renderVisualArea()}
            </div>

            {/* Right side: Steps UI */}
            <div className="explanation-area">
               {manifest.steps.map((step, idx) => (
                 <div key={idx} className={`step-card ${idx === currentStepIdx ? 'active' : ''}`} style={{ display: idx <= currentStepIdx ? 'flex' : 'none' }}>
                    <div className="step-header">
                      <span className="step-badge">Step {idx + 1} of {manifest.steps.length}</span>
                    </div>
                    <h4 className="step-title">{step.title}</h4>
                    <p className="step-text">{step.text}</p>
                 </div>
               ))}
               
               <div className="canvas-controls">
                 <button className="ctrl-btn" onClick={handlePrev} disabled={currentStepIdx === 0}>
                   ← Previous Step
                 </button>
                 <span style={{ fontWeight: 600 }}>{currentStepIdx + 1} / {manifest.steps.length}</span>
                 <button className="ctrl-btn" onClick={handleNext} disabled={currentStepIdx === manifest.steps.length - 1} style={{ background: currentStepIdx !== manifest.steps.length - 1 ? 'rgba(129, 140, 248, 0.2)' : '' }}>
                   {currentStepIdx === manifest.steps.length - 1 ? 'Finished' : 'Next Step →'}
                 </button>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIConceptVisualizer;
