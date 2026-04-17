/**
 * Multi-layered JSON parser for handling inconsistent LLM outputs.
 * @param {string} content - The raw string from the AI.
 * @param {string[]} knownKeys - Optional list of keys to extract in case of total failure (Layer 3).
 * @returns {Object} The parsed JSON object.
 */
export function robustParseJSON(content, knownKeys = ['score', 'strengths', 'improvements', 'suggestions', 'modelAnswer', 'finalFeedback']) {
  // Strip markdown fences and find JSON object
  let raw = content.replace(/```json|```/g, '').trim();
  const firstBrace = raw.indexOf('{');
  const lastBrace = raw.lastIndexOf('}');

  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("No JSON object found in AI response");
  }

  const jsonText = raw.substring(firstBrace, lastBrace + 1);

  // Pre-process: Handle cases where AI uses backticks for code blocks instead of quotes
  const normalizedJson = jsonText.replace(/:\s*`([\s\S]*?)`/g, (match, p1) => {
    return ': "' + p1.replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
  });

  // === LAYER 1: Try direct JSON.parse ===
  try {
    return JSON.parse(normalizedJson);
  } catch (e1) {
    console.log("Layer 1 (direct parse) failed:", e1.message);
  }

  // === LAYER 2: Escape control characters inside strings ===
  try {
    const sanitized = escapeControlCharsInStrings(normalizedJson);
    return JSON.parse(sanitized);
  } catch (e2) {
    console.log("Layer 2 (char sanitizer) failed:", e2.message);
  }

  // === LAYER 3: Extract fields by key name (last resort) ===
  try {
    return extractFieldsByKey(jsonText, knownKeys);
  } catch (e3) {
    console.log("Layer 3 (field extraction) failed:", e3.message);
    throw new Error("All JSON parsing strategies failed. Last error: " + e3.message);
  }
}

/**
 * Walk character by character. Escape literal control chars inside strings.
 */
function escapeControlCharsInStrings(json) {
  let result = '';
  let inString = false;
  let i = 0;

  while (i < json.length) {
    const ch = json[i];
    if (inString) {
      if (ch === '\\') {
        result += ch;
        i++;
        if (i < json.length) result += json[i];
      } else if (ch === '"') {
        result += '"';
        inString = false;
      } else if (ch === '\n') {
        result += '\\n';
      } else if (ch === '\r') {
        result += '\\r';
      } else if (ch === '\t') {
        result += '\\t';
      } else if (ch.charCodeAt(0) < 32) {
        result += '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0');
      } else {
        result += ch;
      }
    } else {
      if (ch === '"') { result += '"'; inString = true; }
      else { result += ch; }
    }
    i++;
  }
  // Remove trailing commas before closing braces/brackets
  result = result.replace(/,\s*([\]}])/g, '$1');
  return result;
}

/**
 * Last-resort: extract known fields by their key names.
 */
function extractFieldsByKey(text, keys) {
  const result = {};

  keys.forEach(key => {
    // Try to determine if it's an array or string based on key name or common patterns
    if (key === 'score') {
      const scoreMatch = text.match(new RegExp('"' + key + '"\\s*:\\s*(\\d+)'));
      result[key] = scoreMatch ? parseInt(scoreMatch[1], 10) : 0;
    } else if (key === 'strengths' || key === 'improvements' || key === 'suggestions' || key === 'keywords') {
      result[key] = extractStringArray(text, key);
    } else {
      result[key] = extractLongString(text, key, keys);
    }
  });

  return result;
}

/**
 * Extract a JSON array of strings for a given key.
 */
function extractStringArray(text, key) {
  const keyPattern = new RegExp('"' + key + '"\\s*:\\s*\\[');
  const keyMatch = keyPattern.exec(text);
  if (!keyMatch) return [];

  const startIdx = keyMatch.index + keyMatch[0].length;
  let depth = 1;
  let i = startIdx;
  while (i < text.length && depth > 0) {
    if (text[i] === '[') depth++;
    else if (text[i] === ']') depth--;
    i++;
  }
  const arrayContent = text.substring(startIdx, i - 1);

  const strings = [];
  const strRegex = /"((?:[^"\\]|\\.)*)"/g;
  let m;
  while ((m = strRegex.exec(arrayContent)) !== null) {
    strings.push(m[1].replace(/\\n/g, '\n').replace(/\\"/g, '"'));
  }
  return strings;
}

/**
 * Extract a long string value for a known key.
 */
function extractLongString(text, key, allKeys) {
  const keyPattern = new RegExp('"' + key + '"\\s*:\\s*"');
  const keyMatch = keyPattern.exec(text);
  if (!keyMatch) return '';

  const startIdx = keyMatch.index + keyMatch[0].length;
  const otherKeys = allKeys.filter(k => k !== key);

  let endIdx = text.length;

  for (const otherKey of otherKeys) {
    const nextKeyPattern = new RegExp(',?\\s*"' + otherKey + '"\\s*:');
    const nextMatch = nextKeyPattern.exec(text.substring(startIdx));
    if (nextMatch) {
      const candidateEnd = startIdx + nextMatch.index;
      if (candidateEnd < endIdx) {
        endIdx = candidateEnd;
      }
    }
  }

  const closingBrace = text.lastIndexOf('}');
  if (closingBrace > startIdx && closingBrace < endIdx) {
    const lastQuoteBeforeBrace = text.lastIndexOf('"', closingBrace);
    if (lastQuoteBeforeBrace > startIdx && lastQuoteBeforeBrace < endIdx) {
      endIdx = lastQuoteBeforeBrace;
    }
  }

  let value = text.substring(startIdx, endIdx);
  value = value.replace(/"\s*,?\s*$/, '');

  // Basic unescaping
  return value.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\t/g, '\t');
}
