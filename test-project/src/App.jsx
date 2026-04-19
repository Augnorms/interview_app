import { useState } from 'react';
import { analyzeAnswer } from './feedback';
import DocumentUploader from './DocumentUploader';
import DailyTopicsUploader from './DailyTopicsUploader';
import CodingModule from './CodingModule';
import AlgoVisualizer from './AlgoVisualizer';
import AIConceptVisualizer from './AIConceptVisualizer';
import './App.css';

const CATEGORIES = {
  frontend: ['Beginner', 'Mid-Level', 'Senior'],
  backend: ['Beginner', 'Mid-Level', 'Senior'],
  ailm: ['Beginner', 'Mid-Level'],
  coding: ['Technical'],
  custom: ['Dynamic'],
  topics: ['Dynamic']
};

const CATEGORY_LABELS = {
  frontend: 'Frontend',
  backend: 'Backend',
  ailm: 'AI/ML',
  coding: 'Coding Challenges',
  custom: 'Custom Resume Match',
  topics: 'Daily Topic Review'
};

function App() {
  const [apiProvider, setApiProvider] = useState('groq');
  const [apiKey, setApiKey] = useState('');
  const [category, setCategory] = useState(null);
  const [difficulty, setDifficulty] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [showApiConfig, setShowApiConfig] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const handleCategorySelect = (selectedCategory) => {
    setCategory(selectedCategory);
    setDifficulty(null);
    setCurrentQuestion(null);
    setAnswer('');
    setFeedback(null);
    setQuestionIndex(0);
  };

  const handleDifficultySelect = (selectedDifficulty) => {
    setDifficulty(selectedDifficulty);
  };

  const generateQuestionWithAI = async () => {
    setIsGenerating(true);
    setFeedback(null);

    try {
      let prompt = `Generate 10 STRICTLY THEORETICAL, non-coding interview questions for ${CATEGORY_LABELS[category]} ${difficulty} level. Return as a VALID JSON array. IMPORTANT: Ensure all string values are properly escaped; do not use literal newlines inside strings. Format: [{"question": "question text", "category": "specific topic", "keywords": ["kw1", "kw2"]}]`;

      if (category === 'frontend') {
        prompt = `Generate 10 STRICTLY THEORETICAL interview questions for Frontend Development (${difficulty} level). Focus on modern frameworks like React, Vue, and core JavaScript (ES6+). STRICTLY FORBIDDEN: Do not generate any coding challenges or syntax-writing questions. Focus ONLY on component architecture, state management, hooks/composition API, performance optimization, and framework-specific patterns. Return as a VALID JSON array. IMPORTANT: Ensure all string values are properly escaped; do not use literal newlines inside strings. Format: [{"question": "question text", "category": "React/Vue/JS", "keywords": ["kw1", "kw2"]}]`;
      } else if (category === 'backend') {
        prompt = `Generate 10 STRICTLY THEORETICAL interview questions for Backend Development (${difficulty} level). Focus on Node/Express, Python FastAPI, Databases (SQL/NoSQL models), and Backend Architecture. STRICTLY FORBIDDEN: Do not generate any coding challenges or SQL-writing questions. Focus ONLY on API design, async patterns, middleware, and database optimizations, systems architecture and DevOps theory. Return as a VALID JSON array. IMPORTANT: Ensure all string values are properly escaped; do not use literal newlines inside strings. Format: [{"question": "question text", "category": "Node/FastAPI/DB", "keywords": ["kw1", "kw2"]}]`;
      }

      let url, headers;
      if (apiProvider === 'groq') {
        url = 'https://api.groq.com/openai/v1/chat/completions';
        headers = {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        };
      } else {
        url = 'https://api.together.ai/v1/chat/completions';
        headers = {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        };
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: apiProvider === 'groq' ? 'llama-3.1-8b-instant' : 'meta-llama/Llama-3.1-8B-Instruct-Turbo',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 2000
        })
      });

      const data = await response.json();
      // console.log("data from model",data)
      let content = data.choices[0].message.content;
      // console.log("content from model", content)
      // Clean up the content to extract JSON
      content = content.replace(/```json|```/g, '').trim();

      // Try to parse as JSON
      let generatedQuestions;
      try {
        generatedQuestions = JSON.parse(content);
      } catch (parseError) {
        // If direct parsing fails, try to find JSON array in the content
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          try {
            let cleanedJson = jsonMatch[0]
              .replace(/,\s*([\]}])/g, '$1')
              .replace(/"((?:[^"\\]|\\.)*)"/g, (match, p1) => {
                return '"' + p1.replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"';
              });
            generatedQuestions = JSON.parse(cleanedJson);
          } catch (secondParseError) {
            throw new Error('Failed to parse JSON from AI response. Response was not valid JSON.');
          }
        } else {
          throw new Error('No JSON array found in AI response.');
        }
      }

      // Validate that we got an array of questions with expected structure
      if (!Array.isArray(generatedQuestions)) {
        throw new Error('AI response was not an array of questions.');
      }

      // Validate each question has required fields
      const validQuestions = generatedQuestions.filter(q =>
        q && typeof q === 'object' && q.question && typeof q.question === 'string'
      );

      if (validQuestions.length === 0) {
        throw new Error('No valid questions found in AI response.');
      }

      setQuestions(validQuestions);
      setQuestionIndex(0);
      setCurrentQuestion(validQuestions[0]);
    } catch (error) {
      console.error('Error generating questions:', error);
      alert('Error generating questions. Please check your API key and try again. Details: ' + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateDynamicQuiz = async (prompt, targetCategory) => {
    if (!apiKey) {
      setShowApiConfig(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setIsGenerating(true);
    setFeedback(null);

    try {

      let url, headers;
      if (apiProvider === 'groq') {
        url = 'https://api.groq.com/openai/v1/chat/completions';
        headers = {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        };
      } else {
        url = 'https://api.together.ai/v1/chat/completions';
        headers = {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        };
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: apiProvider === 'groq' ? 'llama-3.1-8b-instant' : 'meta-llama/Llama-3.1-8B-Instruct-Turbo',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 2000
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || `API request failed with status: ${response.status}`);
      }
      if (!data.choices || !data.choices[0]) {
        throw new Error('API returned an invalid response format (no choices).');
      }

      let content = data.choices[0].message.content;

      // Clean up the content to extract JSON
      content = content.replace(/```json|```/g, '').trim();

      // Try to parse as JSON
      let generatedQuestions;
      try {
        generatedQuestions = JSON.parse(content);
      } catch (parseError) {
        // If direct parsing fails, try to find JSON array in the content
        const jsonMatch = content.match(/\[[\s\S]*\]/);

        let parsedFromArray = false;
        if (jsonMatch) {
          try {
            generatedQuestions = JSON.parse(jsonMatch[0]);
            parsedFromArray = true;
          } catch (secondParseError) {
            try {
              let cleanedJson = jsonMatch[0]
                .replace(/,\s*([\]}])/g, '$1')
                .replace(/"((?:[^"\\]|\\.)*)"/g, (match, p1) => {
                  return '"' + p1.replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"';
                });
              generatedQuestions = JSON.parse(cleanedJson);
              parsedFromArray = true;
            } catch (thirdParseError) {
              // Drop through to block extraction
            }
          }
        }

        // If the AI returned multiple un-arrayed objects like `1. { "question": ... }`
        if (!parsedFromArray) {
          const blocks = content.match(/\{\s*"question"[\s\S]*?\}/g);
          if (blocks && blocks.length > 0) {
            generatedQuestions = [];
            for (let block of blocks) {
              try {
                let cleanBlock = block
                  .replace(/,\s*\}/g, '}') // Remove trailing comma from object
                  .replace(/"((?:[^"\\]|\\.)*)"/g, (match, p1) => {
                    return '"' + p1.replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"';
                  });
                generatedQuestions.push(JSON.parse(cleanBlock));
              } catch (e) {
                // Ignore individual broken blocks
              }
            }
          }

          if (!generatedQuestions || generatedQuestions.length === 0) {
            console.error("AI Model Output:", content);
            throw new Error('No readable JSON questions found in AI response. AI Output: ' + content.substring(0, 200));
          }
        }
      }

      // Validate that we got an array of questions with expected structure
      if (!Array.isArray(generatedQuestions)) {
        throw new Error('AI response was not an array of questions.');
      }

      // Validate each question has required fields
      const validQuestions = generatedQuestions.filter(q =>
        q && typeof q === 'object' && q.question && typeof q.question === 'string'
      );

      if (validQuestions.length === 0) {
        throw new Error('No valid questions found in AI response.');
      }

      setQuestions(validQuestions);
      setQuestionIndex(0);
      setCurrentQuestion(validQuestions[0]);

      // Hook into main UI flow
      setCategory(targetCategory);
      setDifficulty('Dynamic');
    } catch (error) {
      console.error('Error generating custom questions:', error);
      alert('Error generating custom questions. Please check your API key and try again. Details: ' + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateQuestionWithAICustom = (cvContent, jobContent) => {
    const prompt = `Based on the following CV and job description, generate 10 practical, hands-on interview questions. Return as a VALID JSON array. IMPORTANT: Ensure all string values are properly escaped; do not use literal newlines inside strings. \n\nCV Content:\n${cvContent}\n\nJob Description:\n${jobContent}\n\nFormat: [{"question": "question text", "category": "specific topic", "keywords": ["kw1", "kw2"]}]`;
    generateDynamicQuiz(prompt, 'custom');
  };

  const generateQuestionWithAITopics = (topicsText) => {
    const prompt = `Based on the following list of topics/concepts the candidate learned today, generate 10 practical interview questions. Return as a VALID JSON array. IMPORTANT: Ensure all string values are properly escaped; do not use literal newlines inside strings. \n\nTopics Learned:\n${topicsText}\n\nFormat: [{"question": "question text", "category": "specific topic", "keywords": ["kw1", "kw2"]}]`;
    generateDynamicQuiz(prompt, 'topics');
  };

  const handleGetQuestion = () => {
    if (!questions.length) {
      generateQuestionWithAI();
    } else {
      const q = questions[questionIndex];
      setCurrentQuestion(q);
      setAnswer('');
      setFeedback(null);
    }
  };

  const handleSubmitAnswer = async () => {
    setIsEvaluating(true);
    let result;
    try {
      result = await analyzeAnswer(currentQuestion, answer, apiKey, apiProvider);
      setFeedback(result);
    } catch (err) {
      console.error(err);
      alert("Error grading answer. Please try again. Details: " + err.message);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleNextQuestion = () => {
    if (questions.length > 0) {
      setQuestionIndex(prev => (prev + 1) % questions.length);
      setCurrentQuestion(questions[(questionIndex + 1) % questions.length]);
    }
    setAnswer('');
    setFeedback(null);
  };

  const handleRestart = () => {
    setCategory(null);
    setDifficulty(null);
    setCurrentQuestion(null);
    setAnswer('');
    setFeedback(null);
    setQuestionIndex(0);
    setQuestions([]);
  };

  const toggleVoice = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      setVoiceEnabled(!voiceEnabled);
    } else {
      alert('Voice input not supported in this browser');
    }
  };

  const speakQuestion = () => {
    if ('speechSynthesis' in window && currentQuestion?.question && voiceEnabled) {
      const utterance = new SpeechSynthesisUtterance(currentQuestion.question);
      window.speechSynthesis.speak(utterance);
    }
  };


  return (
    <div className="app">
      <header className="header">
        <h1>Interview Practice App</h1>
        <p>Practice technical and behavioral questions with instant AI feedback</p>
        <div className="header-controls">
          <button
            className="ai-toggle"
            onClick={() => setShowApiConfig(!showApiConfig)}
          >
            ⚙️ AI Config
          </button>
          <button
            className="voice-toggle"
            onClick={toggleVoice}
          >
            {voiceEnabled ? '🎤 Voice On' : '🎤 Voice Off'}
          </button>
        </div>
      </header>

      {showApiConfig && (
        <div className="api-config">
          <h3>AI API Configuration</h3>
          <div className="api-provider-select">
            <label>Provider:</label>
            <select
              value={apiProvider}
              onChange={(e) => setApiProvider(e.target.value)}
            >
              <option value="groq">Groq (Free, Fast)</option>
              <option value="together">Together AI (Free Tier)</option>
            </select>
          </div>
          <div className="api-key-input">
            <label>API Key:</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={`Enter your ${apiProvider} API key`}
            />
          </div>
          <div className="api-hints">
            <p><strong>Groq:</strong> Get free key at <a href="https://console.groq.com" target="_blank">console.groq.com</a></p>
            <p><strong>Together AI:</strong> Get free credits at <a href="https://api.together.ai" target="_blank">api.together.ai</a></p>
          </div>
          <button className="save-api-btn" onClick={() => {
            setShowApiConfig(false);
          }}>
            Save & Enable AI Mode
          </button>
        </div>
      )}


      <div className="content">
        {!category ? (
          <div className="category-selection">
            <h2>Select Your Practice Path</h2>
            <div className="category-buttons">
              <DocumentUploader 
                onGenerateQuestions={generateQuestionWithAICustom} 
                isGenerating={isGenerating} 
              />
              <DailyTopicsUploader 
                onGenerateQuestions={generateQuestionWithAITopics} 
                isGenerating={isGenerating} 
              />
              <button
                className="category-btn coding"
                onClick={() => handleCategorySelect('coding')}
              >
                <span className="icon">⌨️</span>
                Coding Challenges
                <span className="count">Algorithms, DS, System Design</span>
              </button>
              <button
                className="category-btn frontend"
                onClick={() => handleCategorySelect('frontend')}
              >
                <span className="icon">💻</span>
                Frontend Development
                <span className="count">React, Vue, JavaScript (ES6+)</span>
              </button>
              <button
                className="category-btn backend"
                onClick={() => handleCategorySelect('backend')}
              >
                <span className="icon">🗄️</span>
                Backend Development
                <span className="count">Node/Express, FastAPI, Databases</span>
              </button>
              <button
                className="category-btn ailm"
                onClick={() => handleCategorySelect('ailm')}
              >
                <span className="icon">🤖</span>
                AI & Machine Learning
                <span className="count">Python, ML Basics, Neural Networks</span>
              </button>
              <button
                className="category-btn visualizer"
                onClick={() => handleCategorySelect('visualizer')}
              >
                <span className="icon">🎨</span>
                Algorithm Toolbox
                <span className="count">Visualize Window, Pointers, Trees</span>
              </button>
              <button
                className="category-btn ai-canvas"
                onClick={() => handleCategorySelect('ai-canvas')}
              >
                <span className="icon">🧠</span>
                AI Concept Canvas
                <span className="count">Dynamic visual explanations</span>
              </button>
            </div>
          </div>
        ) : category === 'visualizer' ? (
          <AlgoVisualizer onBack={handleRestart} />
        ) : category === 'ai-canvas' ? (
          <AIConceptVisualizer apiKey={apiKey} apiProvider={apiProvider} onBack={handleRestart} />
        ) : category === 'coding' ? (
          <CodingModule apiKey={apiKey} apiProvider={apiProvider} onBack={handleRestart} />
        ) : !difficulty ? (
          <div className="difficulty-selection">
            <button className="back-btn-dash" onClick={handleRestart}>← Back to Dashboard</button>
            <h2>Select difficulty level:</h2>
            <div className="difficulty-buttons">
              {CATEGORIES[category].map((level) => (
                <button
                  key={level}
                  className={`difficulty-btn ${level.toLowerCase()}`}
                  onClick={() => handleDifficultySelect(level)}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="practice-area">
            <div className="breadcrumb">
              <button onClick={handleRestart}>← Back</button>
              <span className="badge">{CATEGORY_LABELS[category]} - {difficulty}</span>
            </div>

            {!currentQuestion ? (
              <div className="start-area">
                <h2>Ready to practice {CATEGORY_LABELS[category]} {difficulty} questions?</h2>
                <p>AI will generate 10 questions tailored to your selected level.</p>
                <button
                  className="start-btn"
                  onClick={handleGetQuestion}
                  disabled={isGenerating || !apiKey}
                >
                  {isGenerating ? 'Generating Questions...' : 'Start Practice Session'}
                </button>
                {!apiKey && <p className="api-warning">⚠️ Please configure your API key first</p>}
              </div>
            ) : (
              <div className="question-area">
                <div className="question-card">
                  <div className="question-header">
                    <span className="question-number">Question {questionIndex + 1} of {questions.length}</span>
                    <span className="question-category">{currentQuestion.category || category}</span>
                  </div>
                  <h3>{currentQuestion.question}</h3>
                  <div className="question-actions">
                    <button className="speak-btn" onClick={speakQuestion} title="Listen to question">
                      🔊
                    </button>
                  </div>
                  <div className="keywords-hint">
                    💡 Tip: Focus on {currentQuestion.keywords?.join(', ') || 'key concepts'}
                  </div>
                </div>

                <div className="answer-section">
                  <label>Your Answer:</label>
                  <textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder={category === 'behavioral'
                      ? "Describe the situation using STAR method..."
                      : "Explain your answer in detail..."}
                    disabled={feedback !== null}
                  />
                  <div className="button-row">
                    {!feedback ? (
                      <button
                        className="submit-btn"
                        onClick={handleSubmitAnswer}
                        disabled={answer.trim().length < 5 || isEvaluating}
                      >
                        {isEvaluating ? 'Grading Answer...' : 'Submit Answer'}
                      </button>
                    ) : (
                      <button className="next-btn" onClick={handleNextQuestion}>
                        Next Question →
                      </button>
                    )}
                  </div>
                </div>

                {feedback && (
                  <div className="feedback-section">
                    <div className={`score-badge ${feedback.score >= 50 ? 'good' : 'needs-work'}`}>
                      Score: {feedback.score}/100
                    </div>

                    <div className="feedback-card">
                      <h4>📝 Final Feedback</h4>
                      <p className="final-feedback">{feedback.finalFeedback}</p>

                      {feedback.strengths.length > 0 && (
                        <div className="feedback-group positive">
                          <h5>✓ Strengths:</h5>
                          <ul>
                            {feedback.strengths.map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                      )}

                      {feedback.improvements.length > 0 && (
                        <div className="feedback-group negative">
                          <h5>✗ Areas to Improve:</h5>
                          <ul>
                            {feedback.improvements.map((i, idx) => <li key={idx}>{i}</li>)}
                          </ul>
                        </div>
                      )}

                      {feedback.suggestions.length > 0 && (
                        <div className="feedback-group suggestion">
                          <h5>💡 Suggestions:</h5>
                          <ul>
                            {feedback.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                      )}

                      {feedback.modelAnswer && (
                        <div className="feedback-group model-answer" style={{ background: '#f8fafc', borderLeft: '4px solid #667eea', padding: '15px', marginTop: '20px' }}>
                          <h5 style={{ color: '#4a5568', marginBottom: '10px' }}>🌟 Example Ideal Answer:</h5>
                          <p style={{ lineHeight: '1.6', color: '#2d3748', whiteSpace: 'pre-wrap', fontSize: '0.95rem' }}>{feedback.modelAnswer}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
