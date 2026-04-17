import { robustParseJSON } from './utils';

export async function analyzeAnswer(question, userAnswer, apiKey, apiProvider, isCoding = false) {
  if (!apiKey || !apiProvider) {
    throw new Error("API credentials are required for grading.");
  }

  let prompt;
  if (isCoding) {
    prompt = `As a world-class principal software engineer, evaluate this candidate's code submission.

Challenge: ${question.question}
Candidate Code:
\`\`\`
${userAnswer}
\`\`\`

Respond using EXACTLY this format with these section headers (no JSON, just plain text):

SCORE: <number 0-100>

FEEDBACK: <1-2 sentence summary of the code quality>

STRENGTHS:
- <strength 1>
- <strength 2>

IMPROVEMENTS:
- <improvement 1>
- <improvement 2>

OPTIMIZED SOLUTION:
<provide the complete optimized code solution here>`;

    const url = apiProvider === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.together.ai/v1/chat/completions';

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: apiProvider === 'groq' ? 'llama-3.1-8b-instant' : 'meta-llama/Llama-3.1-8B-Instruct-Turbo',
          messages: [{ role: 'system', content: 'You are a strict, highly technical engineering manager conducting a code review.' }, { role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 1500
        })
      });

      if (!response.ok) throw new Error(`API request failed with status ${response.status}`);

      const data = await response.json();
      const text = data.choices[0].message.content;
      return parsePlainTextFeedback(text);
    } catch (err) {
      console.error("AI grading failed:", err);
      throw err;
    }
  }

  // Non-coding: use JSON as before
  prompt = `As an expert technical and behavioral engineering manager, evaluate this candidate's answer to the following question.
  Question: ${question.question}
  Expected Keywords/Topics: ${question.keywords?.join(", ") || "General concepts"}

  Candidate Answer:
  "${userAnswer}"

  Please evaluate the answer and provide feedback strictly in the following JSON format. 
  IMPORTANT: 
  1. Ensure the output is VALID JSON.
  2. Escape all newlines in string values as \\n.
  3. Do not include any conversational text before or after the JSON block.
  4. Escape all double quotes within string values using \\".

  {
    "score": <number between 0-100 indicating accuracy and depth>,
    "strengths": ["string", "string"],
    "improvements": ["string", "string"],
    "suggestions": ["string"],
    "modelAnswer": "A highly professional, comprehensive 2-3 paragraph ideal answer to the question",
    "finalFeedback": "A concise, conversational summary of their performance"
  }`;

  const url = apiProvider === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.together.ai/v1/chat/completions';

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: apiProvider === 'groq' ? 'llama-3.1-8b-instant' : 'meta-llama/Llama-3.1-8B-Instruct-Turbo',
        messages: [{ role: 'system', content: 'You are a strict, highly technical engineering manager conducting an interview.' }, { role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 1500
      })
    });

    if (!response.ok) throw new Error(`API request failed with status ${response.status}`);

    const data = await response.json();
    const rawContent = data.choices[0].message.content;

    // Try JSON parsing first, fall back to plain text if it fails
    try {
      return robustParseJSON(rawContent);
    } catch (parseErr) {
      console.warn("JSON parsing failed, using raw text fallback:", parseErr.message);
      // Wrap the raw AI response into a feedback object so the user always gets something
      return {
        score: 50,
        strengths: ["AI provided feedback but in an unexpected format"],
        improvements: [],
        suggestions: [],
        modelAnswer: rawContent,
        finalFeedback: rawContent.substring(0, 500)
      };
    }
  } catch (err) {
    console.error("AI grading failed:", err);
    throw err;
  }
}

/**
 * Parse plain text feedback with section markers into a feedback object.
 * No JSON involved — completely immune to code/quote/HTML issues.
 */
function parsePlainTextFeedback(text) {
  const result = {
    score: 0,
    strengths: [],
    improvements: [],
    suggestions: [],
    modelAnswer: '',
    finalFeedback: ''
  };

  // Extract score
  const scoreMatch = text.match(/SCORE:\s*(\d+)/i);
  if (scoreMatch) result.score = parseInt(scoreMatch[1], 10);

  // Extract feedback summary
  const feedbackMatch = text.match(/FEEDBACK:\s*([\s\S]*?)(?=\n\s*(?:STRENGTHS|IMPROVEMENTS|OPTIMIZED|$))/i);
  if (feedbackMatch) result.finalFeedback = feedbackMatch[1].trim();

  // Extract strengths (bullet points)
  const strengthsMatch = text.match(/STRENGTHS:\s*([\s\S]*?)(?=\n\s*(?:IMPROVEMENTS|OPTIMIZED|$))/i);
  if (strengthsMatch) {
    result.strengths = strengthsMatch[1]
      .split('\n')
      .map(line => line.replace(/^[\s\-\*•]+/, '').trim())
      .filter(line => line.length > 0);
  }

  // Extract improvements (bullet points)
  const improvementsMatch = text.match(/IMPROVEMENTS:\s*([\s\S]*?)(?=\n\s*(?:OPTIMIZED|SUGGESTIONS|$))/i);
  if (improvementsMatch) {
    result.improvements = improvementsMatch[1]
      .split('\n')
      .map(line => line.replace(/^[\s\-\*•]+/, '').trim())
      .filter(line => line.length > 0);
  }

  // Extract optimized solution (everything after the header)
  const solutionMatch = text.match(/OPTIMIZED SOLUTION:\s*([\s\S]*?)$/i);
  if (solutionMatch) {
    result.modelAnswer = solutionMatch[1]
      .replace(/^```[\w]*\n?/, '')  // Remove opening code fence
      .replace(/\n?```\s*$/, '')     // Remove closing code fence
      .trim();
  }

  return result;
}
