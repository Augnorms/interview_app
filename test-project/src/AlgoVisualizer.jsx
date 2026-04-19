import { useState, useEffect, useRef } from 'react';
import Editor from 'react-simple-code-editor';
import { highlight, languages } from 'prismjs/components/prism-core';
import 'prismjs/components/prism-javascript';
import 'prismjs/themes/prism-tomorrow.css';
import { robustParseJSON } from './utils';
import './AlgoVisualizer.css';

const ALGORITHMS = {
  beginner: [
    { 
      id: 'sliding-window', 
      name: 'Sliding Window', 
      icon: '🪟', 
      description: 'Track a subset of data over an array.',
      definition: 'A technique that maintains a window (subset) of an array by moving "start" and "end" pointers. Used to convert O(N²) nested loops into a single O(N) pass.',
      typicalQuestions: [
        { title: 'Maximum sum subarray of size K', statement: 'Given an array of integers and a number K, find the maximum sum of a contiguous subarray of size K.' },
        { title: 'Longest substring without repeating characters', statement: 'Given a string s, find the length of the longest substring without repeating characters.' },
        { title: 'Smallest subarray with a given sum', statement: 'Given an array of positive integers and a target sum, find the minimal length of a contiguous subarray whose sum is greater than or equal to the target.' }
      ]
    },
    { 
      id: 'two-pointers', 
      name: 'Two Pointers', 
      icon: '🎯', 
      description: 'Use two indices to scan an array.',
      definition: 'Using two independent pointers that iterate over the data structure at different speeds or from different ends. Extremely effective on sorted arrays.',
      typicalQuestions: [
        { title: 'Sorted Two Sum', statement: 'Given an array of integers that is already sorted in non-decreasing order, find two numbers such that they add up to a specific target number.' },
        { title: 'Remove duplicates from sorted array', statement: 'Given an integer array sorted in non-decreasing order, remove the duplicates in-place such that each unique element appears only once.' },
        { title: 'Container with most water', statement: 'Given an integer array height where the elements represent vertical lines, find two lines that together with the x-axis form a container that contains the most water.' }
      ]
    },
    { 
      id: 'hashing', 
      name: 'Hashing / Map', 
      icon: '🧹', 
      description: 'Count frequencies or check for duplicates.',
      definition: 'Using a collection of keys and values (HashMap/HashSet) for O(1) average time lookups. Critical for tracking frequency, state, or membership.',
      typicalQuestions: [
        { title: 'Contains Duplicate', statement: 'Given an integer array nums, return true if any value appears at least twice in the array, and return false if every element is distinct.' },
        { title: 'Group Anagrams', statement: 'Given an array of strings strs, group the anagrams together. You can return the answer in any order.' },
        { title: 'First Unique Character', statement: 'Given a string s, find the first non-repeating character in it and return its index. If it does not exist, return -1.' }
      ]
    },
    { 
      id: 'prefix-sum', 
      name: 'Prefix Sum', 
      icon: '➕', 
      description: 'Fast subarray range sum lookups.',
      definition: 'Preprocessing an array by creating a sequence of partial sums. Allows O(1) time calculation of the sum of any subarray range [L, R].',
      typicalQuestions: [
        { title: 'Range Sum Query', statement: 'Given an integer array nums, handle multiple queries that ask for the sum of the elements of nums between indices left and right inclusive.' },
        { title: 'Subarray Sum Equals K', statement: 'Given an array of integers nums and an integer k, return the total number of subarrays whose sum equals to k.' },
        { title: 'Find Pivot Index', statement: 'Given an array of integers nums, calculate the pivot index of this array. The pivot index is the index where the sum of all the numbers strictly to the left of the index is equal to the sum of all the numbers strictly to the index\'s right.' }
      ]
    }
  ],
  intermediate: [
    { 
      id: 'bfs', 
      name: 'BFS', 
      icon: '🕸️', 
      description: 'Explore level by level.',
      definition: 'Breadth-First Search: A graph/tree traversal that visits all neighbors at the current depth before moving to the next level. Implemented with a Queue.',
      typicalQuestions: [
        { title: 'Shortest path in unweighted graph', statement: 'Given an unweighted graph, a source, and a destination, find the shortest path from source to destination in terms of number of edges.' },
        { title: 'Level Order Traversal', statement: 'Given the root of a binary tree, return the level order traversal of its nodes\' values. (i.e., from left to right, level by level).' },
        { title: 'Rotting Oranges', statement: 'You are given an m x n grid where each cell can have one of three values: 0 (empty), 1 (fresh orange), or 2 (rotten orange). Every minute, any fresh orange that is 4-directionally adjacent to a rotten orange becomes rotten. Return the minimum number of minutes that must elapse until no cell has a fresh orange.' }
      ]
    },
    { 
      id: 'dfs', 
      name: 'DFS', 
      icon: '🌲', 
      description: 'Explore branch by branch.',
      definition: 'Depth-First Search: A graph/tree traversal that explores as far as possible along each branch before backtracking. Implemented with Recursion or a Stack.',
      typicalQuestions: [
        { title: 'Find all paths from Source to Target', statement: 'Given a directed acyclic graph (DAG) of n nodes, find all possible paths from node 0 to node n-1 and return them in any order.' },
        { title: 'Number of Islands', statement: 'Given an m x n 2D binary grid grid which represents a map of 1s (land) and 0s (water), return the number of islands. An island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.' },
        { title: 'Maximum Depth of Binary Tree', statement: 'Given the root of a binary tree, return its maximum depth. A binary tree\'s maximum depth is the number of nodes along the longest path from the root node down to the farthest leaf node.' }
      ]
    }
  ]
};

const SNIPPETS = {
  'sliding-window': [
    "function maxSubarraySum(arr, k) {",
    "  let maxSum = 0, windowSum = 0, start = 0;",
    "  for (let end = 0; end < arr.length; end++) {",
    "    windowSum += arr[end];",
    "    if (end >= k - 1) {",
    "      maxSum = Math.max(maxSum, windowSum);",
    "      windowSum -= arr[start];",
    "      start++;",
    "    }",
    "  }",
    "  return maxSum;",
    "}"
  ],
  'two-pointers': [
    "function twoSumSorted(arr, target) {",
    "  let left = 0, right = arr.length - 1;",
    "  while (left < right) {",
    "    let sum = arr[left] + arr[right];",
    "    if (sum === target) return [left, right];",
    "    if (sum < target) left++;",
    "    else right--;",
    "  }",
    "  return null;",
    "}"
  ],
  'bfs': [
    "function bfs(root) {",
    "  let queue = [root];",
    "  while (queue.length > 0) {",
    "    let node = queue.shift();",
    "    process(node);",
    "    if (node.left) queue.push(node.left);",
    "    if (node.right) queue.push(node.right);",
    "  }",
    "}"
  ],
  'dfs': [
    "function dfs(node) {",
    "  if (!node) return;",
    "  process(node);",
    "  dfs(node.left);",
    "  dfs(node.right);",
    "}"
  ],
  'hashing': [
    "function findAllDuplicates(arr) {",
    "  let seen = [], duplicates = [];",
    "  for (let num of arr) {",
    "    if (seen.includes(num)) {",
    "      duplicates.push(num);",
    "    } else {",
    "      seen.push(num);",
    "    }",
    "  }",
    "  return duplicates;",
    "}"
  ],
  'prefix-sum': [
    "function getPrefixSum(arr) {",
    "  let prefix = new Array(arr.length).fill(0);",
    "  prefix[0] = arr[0];",
    "  for (let i = 1; i < arr.length; i++) {",
    "    prefix[i] = prefix[i-1] + arr[i];",
    "  }",
    "  return prefix;",
    "}"
  ]
};

const AlgoVisualizer = ({ apiKey, apiProvider, onBack }) => {
  const [selectedAlgo, setSelectedAlgo] = useState(null);
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [history, setHistory] = useState([]);
  
  // Practice IDE States
  const [practiceQuestion, setPracticeQuestion] = useState(null);
  const [code, setCode] = useState('function solution(nums) {\n  // Write your logic here\n}');
  const [isGrading, setIsGrading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [data, setData] = useState({
    array: [2, 1, 5, 1, 3, 2],
    k: 3,
    left: 0,
    right: 0,
    windowSum: 0,
    maxSum: 0,
    target: 7,
    treeNodes: [
      { id: 1, val: 1, children: [2, 3] },
      { id: 2, val: 2, children: [4, 5] },
      { id: 3, val: 3, children: [6] },
      { id: 4, val: 4, children: [] },
      { id: 5, val: 5, children: [] },
      { id: 6, val: 6, children: [] }
    ],
    visited: [],
    queue: [],
    stack: [],
    seenArray: [],
    prefixArray: [],
    currIdx: 0,
    currentLine: 0,
    isFinished: false,
    duplicates: [],
    isAdding: false,
    sourceIndices: null,
    message: "Select an algorithm to begin visualization"
  });

  const timerRef = useRef(null);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        handleStepForward();
      }, 1500);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isPlaying, step, selectedAlgo]);

  const resetViz = (algoId) => {
    setStep(0);
    setIsPlaying(false);
    setHistory([]);
    if (algoId === 'sliding-window') {
      setData(prev => ({
        ...prev,
        array: [2, 1, 5, 1, 3, 2],
        k: 3,
        left: 0,
        right: 0,
        windowSum: 0,
        maxSum: 0,
        currentLine: 1,
        message: "Initializing pointers. k = 3"
      }));
    } else if (algoId === 'two-pointers') {
      setData(prev => ({
        ...prev,
        array: [1, 2, 3, 4, 6, 8],
        left: 0,
        right: 5,
        target: 10,
        currentLine: 1,
        message: "Looking for two numbers that sum to 10"
      }));
    } else if (algoId === 'bfs') {
      setData(prev => ({
        ...prev,
        visited: [],
        queue: [1],
        currentLine: 1,
        message: "Starting BFS from root (1)"
      }));
    } else if (algoId === 'dfs') {
      setData(prev => ({
        ...prev,
        visited: [],
        stack: [1],
        currentLine: 1,
        message: "Starting DFS from root (1)"
      }));
    } else if (algoId === 'hashing') {
      setData(prev => ({
        ...prev,
        array: [3, 1, 4, 1, 5, 9, 3],
        seenArray: [],
        currIdx: 0,
        currentLine: 1,
        isFinished: false,
        duplicates: [],
        message: "Scanning for all duplicates in the array"
      }));
    } else if (algoId === 'prefix-sum') {
      setData(prev => ({
        ...prev,
        array: [1, 2, 3, 4, 5],
        prefixArray: new Array(5).fill(null),
        currIdx: 0,
        currentLine: 1,
        message: "Initializing prefix sum array"
      }));
    }
  };

  const handleAlgoSelect = (algo) => {
    setSelectedAlgo(algo);
    setPracticeQuestion(null);
    setFeedback(null);
    resetViz(algo.id);
  };

  const handleGrade = async () => {
    if (!apiKey) {
      alert("Please configure your API credentials on the main dashboard first!");
      return;
    }
    setIsGrading(true);
    setFeedback(null);
    try {
      const prompt = `You are a strict, principal algorithm interviewer. Evaluate this submission for the generic topic "${selectedAlgo.name}" addressing the problem: "${practiceQuestion.title}: ${practiceQuestion.statement}".
      
      Candidate Code:
      \`\`\`javascript
      ${code}
      \`\`\`

      Respond ONLY with valid JSON in this exact format:
      {
        "timeComplexity": "O(N)",
        "spaceComplexity": "O(1)",
        "bugFeedback": "Are there any logic bugs or edge cases missed? Explain briefly.",
        "optimizedCode": "Provide the fully optimal JS solution code here"
      }
      Escape all internal double quotes and newlines.`;

      const url = apiProvider === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.together.ai/v1/chat/completions';
      const modelStr = apiProvider === 'groq' ? 'llama-3.1-8b-instant' : 'meta-llama/Llama-3.1-8B-Instruct-Turbo';

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: modelStr,
          messages: [{ role: 'system', content: 'You are an algorithm grader.' }, { role: 'user', content: prompt }],
          temperature: 0.2
        })
      });

      if (!response.ok) throw new Error("API Grader failed");
      const respData = await response.json();
      const rawContent = respData.choices[0].message.content;
      
      const parsed = robustParseJSON(rawContent, ['timeComplexity', 'spaceComplexity', 'bugFeedback', 'optimizedCode']);
      setFeedback(parsed);
    } catch (err) {
      console.error(err);
      alert("Grading failed: " + err.message);
    } finally {
      setIsGrading(false);
    }
  };

  const handleStepForward = () => {
    if (!selectedAlgo) return;

    // Save current state to history before moving forward
    setHistory(prev => [...prev, JSON.parse(JSON.stringify(data))]);

    const { id } = selectedAlgo;
    
    if (id === 'sliding-window') {
      if (data.right >= data.array.length) {
        setIsPlaying(false);
        setData(prev => ({ ...prev, message: `Finished! Max Sum found: ${prev.maxSum}`, currentLine: 10 }));
        return;
      }

      setStep(s => s + 1);
      
      // Basic Sliding Window Logic Stepper
      setData(prev => {
        let { left, right, windowSum, maxSum, array, k } = prev;
        
        // This is a simplified state machine for the loop
        if (prev.currentLine === 1) {
            return { ...prev, currentLine: 2, message: "Setting initial variables" };
        }
        if (prev.currentLine === 2 || prev.currentLine === 9) {
            if (right >= array.length) return { ...prev, currentLine: 10 };
            return { ...prev, currentLine: 3, message: `Examining element at index ${right}: ${array[right]}` };
        }
        if (prev.currentLine === 3) {
            const newSum = windowSum + array[right];
            return { ...prev, windowSum: newSum, currentLine: 4, message: `Add element: windowSum = ${windowSum} + ${array[right]} = ${newSum}` };
        }
        if (prev.currentLine === 4) {
            if (right >= k - 1) return { ...prev, currentLine: 5, message: "Window size reached K, checking maxSum" };
            return { ...prev, right: right + 1, currentLine: 2 };
        }
        if (prev.currentLine === 5) {
            const currentSum = windowSum; // Sum already updated in step 3
            const newMax = Math.max(maxSum, currentSum);
            return { ...prev, maxSum: newMax, currentLine: 6, message: `Check maxSum: max(${maxSum}, ${currentSum}) = ${newMax}` };
        }
        if (prev.currentLine === 6) {
            const newSum = windowSum - array[left];
            return { ...prev, windowSum: newSum, currentLine: 7, message: `Slide window (Remove left): windowSum = ${windowSum} - ${array[left]} = ${newSum}` };
        }
        if (prev.currentLine === 7) {
            return { ...prev, left: left + 1, right: right + 1, currentLine: 2, message: "Sliding window right" };
        }

        return prev;
      });
    }

    if (id === 'two-pointers') {
      setData(prev => {
        let { left, right, array, target, currentLine } = prev;
        
        if (currentLine === 5 || currentLine === 9 || prev.isFinished) {
            setIsPlaying(false);
            return prev;
        }

        if (left >= right && currentLine === 3) {
            setIsPlaying(false);
            return { ...prev, isFinished: true, message: "No pair found", currentLine: 9 };
        }

        // Granular state machine for Two Pointers
        if (currentLine === 1 || currentLine === 10) {
            return { ...prev, currentLine: 2, message: "Initializing pointers" };
        }
        if (currentLine === 2) {
            return { ...prev, currentLine: 3, message: "Checking if pointers have crossed" };
        }
        if (currentLine === 3) {
            return { ...prev, currentLine: 4, message: `Calculating sum: ${array[left]} + ${array[right]} = ${array[left] + array[right]}` };
        }
        if (currentLine === 4) {
            const sum = array[left] + array[right];
            if (sum === target) {
                setIsPlaying(false);
                return { ...prev, currentLine: 5, isFinished: true, message: `Match Found! ${sum} === ${target}` };
            }
            if (sum < target) return { ...prev, currentLine: 6, message: `Sum (${sum}) < Target (${target}) -> Need larger sum` };
            return { ...prev, currentLine: 7, message: `Sum (${sum}) > Target (${target}) -> Need smaller sum` };
        }
        if (currentLine === 6) {
            return { ...prev, left: left + 1, currentLine: 3, message: "Moving left pointer right to increase sum" };
        }
        if (currentLine === 7) {
            return { ...prev, right: right - 1, currentLine: 3, message: "Moving right pointer left to decrease sum" };
        }

        return { ...prev, currentLine: 2 };
      });
    }

    if (id === 'bfs') {
        setData(prev => {
            if (prev.queue.length === 0) {
                setIsPlaying(false);
                return { ...prev, message: "BFS complete!", currentLine: 10 };
            }
            let nextQueue = [...prev.queue];
            let currId = nextQueue.shift();
            let currNode = prev.treeNodes.find(n => n.id === currId);
            let nextVisited = [...prev.visited, currId];
            
            currNode.children.forEach(childId => {
                if (!nextVisited.includes(childId) && !nextQueue.includes(childId)) {
                    nextQueue.push(childId);
                }
            });

            return { 
                ...prev, 
                visited: nextVisited, 
                queue: nextQueue, 
                message: `Visiting node ${currId}, adding children to queue`,
                currentLine: 4
            };
        });
    }

    if (id === 'dfs') {
        setData(prev => {
            if (prev.stack.length === 0) {
                setIsPlaying(false);
                return { ...prev, message: "DFS complete!", currentLine: 10 };
            }
            let nextStack = [...prev.stack];
            let currId = nextStack.pop();
            let currNode = prev.treeNodes.find(n => n.id === currId);
            let nextVisited = [...prev.visited, currId];
            
            // For visualization we push children in reverse so left is processed first
            [...currNode.children].reverse().forEach(childId => {
                if (!nextVisited.includes(childId) && !nextStack.includes(childId)) {
                    nextStack.push(childId);
                }
            });

            return { 
                ...prev, 
                visited: nextVisited, 
                stack: nextStack, 
                message: `Exploring node ${currId}`,
                currentLine: 3
            };
        });
    }

    if (id === 'hashing') {
        setData(prev => {
            let { array, seenArray, currIdx, currentLine, duplicates } = prev;
            if (currIdx >= array.length) {
                setIsPlaying(false);
                return { ...prev, isFinished: true, message: `Finished! Found ${duplicates.length} duplicate(s).`, currentLine: 12 };
            }

            if (currentLine === 1 || currentLine === 9 || currentLine === 10) {
                return { ...prev, currentLine: 3, message: `Next element: ${array[currIdx]}` };
            }
            if (currentLine === 3) {
                return { ...prev, currentLine: 4, message: `Checking if ${array[currIdx]} is in seen list...` };
            }
            if (currentLine === 4) {
                const isDup = (seenArray || []).includes(array[currIdx]);
                if (isDup) {
                    return { ...prev, currentLine: 5, duplicates: [...duplicates, array[currIdx]], message: `Duplicate! ${array[currIdx]} found again.` };
                }
                return { ...prev, currentLine: 7, message: `${array[currIdx]} has not been seen before.` };
            }
            if (currentLine === 5) {
                return { ...prev, currentLine: 10, currIdx: currIdx + 1, message: `Added ${array[currIdx]} to duplicates list.` };
            }
            if (currentLine === 7) {
                const nextSeen = [...(seenArray || []), array[currIdx]];
                return { ...prev, seenArray: nextSeen, currentLine: 8, message: `Marking ${array[currIdx]} as seen.` };
            }
            if (currentLine === 8) {
                return { ...prev, currentLine: 10, currIdx: currIdx + 1, message: "Moving to next number..." };
            }
            return prev;
        });
    }

    if (id === 'prefix-sum') {
        setData(prev => {
            let { array, prefixArray, currIdx, currentLine } = prev;
            if (currIdx >= array.length && currentLine >= 5) {
                setIsPlaying(false);
                return { ...prev, message: "Prefix Sum array complete!", currentLine: 8 };
            }

            if (currentLine === 1) {
                return { ...prev, currentLine: 2, message: "Initializing prefix[0] as first element" };
            }
            if (currentLine === 2) {
                let nextPrefix = [...prefixArray];
                nextPrefix[0] = array[0];
                return { ...prev, prefixArray: nextPrefix, currentLine: 3, message: `prefix[0] = ${array[0]}` };
            }
            if (currentLine === 3) {
                return { 
                    ...prev, 
                    currentLine: 4, 
                    currIdx: 1, 
                    isAdding: false,
                    message: `Entering loop... index = 1` 
                };
            }
            if (currentLine === 6) {
                return { 
                    ...prev, 
                    currentLine: 4, 
                    currIdx: currIdx + 1, 
                    isAdding: false,
                    message: `Iterating... next index = ${currIdx + 1}` 
                };
            }
            if (currentLine === 4) {
                if (currIdx >= array.length) return { ...prev, isFinished: true, currentLine: 8, message: "Final Prefix Sum array calculated!" };
                return { 
                    ...prev, 
                    currentLine: 5, 
                    isAdding: true,
                    sourceIndices: { arrayIdx: currIdx, prefixIdx: currIdx - 1 },
                    message: `Gathering arr[${currIdx}] and prefix[${currIdx-1}]` 
                };
            }
            if (currentLine === 5) {
                let nextPrefix = [...prefixArray];
                const prevSum = nextPrefix[currIdx - 1];
                const currentVal = array[currIdx];
                nextPrefix[currIdx] = prevSum + currentVal;
                return { 
                    ...prev, 
                    prefixArray: nextPrefix, 
                    currentLine: 6, 
                    isAdding: true, // Keep adding true to show the result bubble
                    message: `Logic: ${prevSum} + ${currentVal} = ${prevSum + currentVal}` 
                };
            }
            if (currentLine === 6) {
                return { ...prev, currIdx: currIdx + 1, currentLine: 4 };
            }

            return prev;
        });
    }
  };

  const handleStepBackward = () => {
    if (history.length === 0) return;
    
    const prevStates = [...history];
    const lastState = prevStates.pop();
    
    setHistory(prevStates);
    setData(lastState);
    setStep(s => Math.max(0, s - 1));
  };

  const handleLineClick = (lineNum) => {
    // Search history for the most recent state that was on this line
    const stateInHistory = [...history].reverse().find(s => s.currentLine === lineNum);
    if (stateInHistory) {
      // If found in history, jump back
      const index = history.findIndex(s => s === stateInHistory);
      setHistory(history.slice(0, index));
      setData(stateInHistory);
      setStep(index);
    } else {
      // If not in history, could potentially run forward, but for now just inform
      console.log("Line not yet reached or not in history");
    }
  };

  const renderArray = () => {
    return (
      <div className="array-container" style={{ flexDirection: 'column', gap: '60px' }}>
        <div style={{ display: 'flex', gap: '12px', position: 'relative' }}>
          {data.array.map((val, idx) => {
            const isLeft = selectedAlgo?.id === 'two-pointers' && idx === data.left;
            const isRight = selectedAlgo?.id === 'two-pointers' && idx === data.right;
            const isWindow = selectedAlgo?.id === 'sliding-window' && idx >= data.left && idx <= data.right;
            const isCurrent = (selectedAlgo?.id === 'hashing' || selectedAlgo?.id === 'prefix-sum') && idx === data.currIdx;

            return (
              <div 
                key={idx} 
                className={`array-element ${isWindow || isCurrent ? 'active' : ''} ${isLeft || isRight ? 'highlight' : ''} ${data.isAdding && data.sourceIndices?.arrayIdx === idx ? 'source-pulse' : ''}`}
              >
                {val}
                {selectedAlgo?.id === 'two-pointers' && idx === data.left && (
                  <div className="pointer pointer-left">L<div className="pointer-arrow" /></div>
                )}
                {selectedAlgo?.id === 'two-pointers' && idx === data.right && (
                  <div className="pointer pointer-right">R<div className="pointer-arrow" /></div>
                )}
                {isCurrent && (
                  <div className="pointer pointer-left" style={{ background: '#a5b4fc' }}>☝️<div className="pointer-arrow" style={{ borderTopColor: '#a5b4fc' }} /></div>
                )}
              </div>
            );
          })}
          {selectedAlgo?.id === 'sliding-window' && (
             <div 
               className="window-overlay" 
               style={{ 
                 left: `calc(${data.left * 72}px)`,
                 width: `${(data.right - data.left + 1) * 72 - 12}px`
               }}
             />
          )}
        </div>

        {selectedAlgo?.id === 'prefix-sum' && (
          <div className="prefix-flow-container">
             {data.isAdding && data.sourceIndices && (
               <div className="math-bubble" style={{ left: `calc(${data.sourceIndices.arrayIdx * 72}px + 36px)`, top: '0px' }}>
                 {data.prefixArray[data.sourceIndices.prefixIdx]} + {data.array[data.sourceIndices.arrayIdx]} = {data.prefixArray[data.sourceIndices.prefixIdx] + data.array[data.sourceIndices.arrayIdx]}
               </div>
             )}
             <div className="map-title" style={{ marginBottom: '10px' }}>Prefix Sum Array</div>
             <div style={{ display: 'flex', gap: '12px' }}>
                {data.prefixArray.map((val, idx) => (
                  <div key={idx} className={`array-element ${val !== null ? 'highlight' : ''} ${data.isAdding && data.sourceIndices?.prefixIdx === idx ? 'source-pulse' : ''}`}>
                    {val !== null ? val : '?'}
                    <div className="array-sub-label">P[{idx}]</div>
                  </div>
                ))}
             </div>
          </div>
        )}

        {selectedAlgo?.id === 'hashing' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', width: '100%' }}>
            <div className="map-container">
              <div className="map-title" style={{ width: '100%', textAlign: 'center' }}>Seen Elements (History)</div>
              {data.seenArray.map((val, idx) => (
                <div key={idx} className="map-row highlight">
                  <span className="map-val">{val}</span>
                </div>
              ))}
              {data.seenArray.length === 0 && <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Empty List</p>}
            </div>
            {data.duplicates.length > 0 && (
              <div className="map-container" style={{ borderColor: '#f87171' }}>
                <div className="map-title" style={{ width: '100%', textAlign: 'center', color: '#f87171' }}>Duplicates Found</div>
                {data.duplicates.map((val, idx) => (
                  <div key={idx} className="map-row" style={{ background: 'rgba(248, 113, 113, 0.1)', borderColor: '#f87171', border: '1px solid' }}>
                    <span className="map-val" style={{ color: '#f87171' }}>{val}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderTree = () => {
      // Very static layout for the example tree nodes
      const levels = [
          [1],
          [2, 3],
          [4, 5, 6]
      ];

      return (
          <div className="tree-container">
              {levels.map((level, lIdx) => (
                  <div key={lIdx} className="tree-row">
                      {level.map(id => {
                          const isVisited = data.visited.includes(id);
                          const isCurrent = (selectedAlgo?.id === 'bfs' && data.queue[0] === id) || (selectedAlgo?.id === 'dfs' && data.stack[data.stack.length-1] === id);
                          return (
                              <div key={id} className={`tree-node ${isVisited ? 'visited' : ''} ${isCurrent ? 'current' : ''}`}>
                                  {id}
                              </div>
                          );
                      })}
                  </div>
              ))}
              <div className="step-info">
                  {selectedAlgo?.id === 'bfs' ? `Queue: [${data.queue.join(', ')}]` : `Stack: [${data.stack.join(', ')}]`}
              </div>
          </div>
      )
  }

  return (
    <div className="algo-visualizer-container">
      <div className="algo-header">
        <button className="back-btn" onClick={onBack}>← Back to Dashboard</button>
        <h2>Algorithm Toolbox</h2>
        <div style={{ width: 140 }} />
      </div>

      {!selectedAlgo ? (
        <div className="algo-menu">
          <div className="level-section">
            <h3>Beginner Level (Foundations)</h3>
            <div className="algo-grid">
              {ALGORITHMS.beginner.map(algo => (
                <div 
                  key={algo.id} 
                  className="algo-menu-card"
                  onClick={() => handleAlgoSelect(algo)}
                >
                  <span className="icon">{algo.icon}</span>
                  <div>
                    <h4>{algo.name}</h4>
                    <p>{algo.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="level-section">
            <h3>Intermediate Level</h3>
            <div className="algo-grid">
              {ALGORITHMS.intermediate.map(algo => (
                <div 
                  key={algo.id} 
                  className="algo-menu-card"
                  onClick={() => handleAlgoSelect(algo)}
                >
                  <span className="icon">{algo.icon}</span>
                  <div>
                    <h4>{algo.name}</h4>
                    <p>{algo.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="algo-display-area">
          <div className="viz-panel">
            {data.isFinished && (
              <div className="finished-banner">
                <span>🎉</span> Session Complete! Algorithm finished.
              </div>
            )}
            <h3 style={{ textAlign: 'center' }}>{selectedAlgo.name} Visualization</h3>
            
            {['bfs', 'dfs'].includes(selectedAlgo.id) ? renderTree() : renderArray()}

            <div className="controls-panel">
              <div className="step-info">{data.message}</div>
              <div className="control-buttons">
                <button className="btn-ctrl" onClick={() => resetViz(selectedAlgo.id)}>🔄 Reset</button>
                <button 
                  className="btn-ctrl" 
                  onClick={handleStepBackward}
                  disabled={history.length === 0}
                >
                  ⏮️ Step Back
                </button>
                <button className="btn-ctrl primary" onClick={handleStepForward}>⏭️ Step Forward</button>
                <button className="btn-ctrl" onClick={() => setIsPlaying(!isPlaying)}>
                  {isPlaying ? '⏸️ Pause' : '▶️ Play'}
                </button>
              </div>
            </div>
          </div>

          <div className="code-panel">
            <h4 style={{ color: '#818cf8', marginBottom: '15px' }}>Logic ({selectedAlgo.id}.js) - Click to Jump</h4>
            {SNIPPETS[selectedAlgo.id].map((line, idx) => (
              <div 
                key={idx} 
                className={`code-line ${data.currentLine === idx + 1 ? 'active' : ''}`}
                style={{ whiteSpace: 'pre', cursor: 'pointer' }}
                onClick={() => handleLineClick(idx + 1)}
              >
                {line}
              </div>
            ))}
          </div>

          <div className="info-panel">
            <div className="info-section">
              <h4 className="info-title">📖 Definition</h4>
              <p className="info-text">{selectedAlgo.definition}</p>
            </div>
            <div className="info-section">
              <h4 className="info-title">❓ Select a Challenge to Practice</h4>
              <div className="questions-list" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}>
                {selectedAlgo.typicalQuestions.map((questionObj, qIdx) => (
                  <button 
                    key={qIdx} 
                    className={`question-btn ${practiceQuestion?.title === questionObj.title ? 'active' : ''}`}
                    onClick={() => {
                        setPracticeQuestion(questionObj);
                        setFeedback(null);
                        setCode('function solution(nums) {\n  // Write your logic here\n}');
                    }}
                  >
                    🚀 {questionObj.title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {practiceQuestion && (
              <div className="practice-workspace">
                 <div className="embedded-editor-container">
                    <div className="embedded-editor-header">
                       <div style={{display: 'flex', flexDirection: 'column', gap: '5px'}}>
                         <span style={{fontWeight: 700}}>📝 {practiceQuestion.title}</span>
                         <span style={{fontSize: '0.8rem', color: '#94a3b8', whiteSpace: 'normal'}}>{practiceQuestion.statement}</span>
                       </div>
                       <span style={{color: '#818cf8', flexShrink: 0, marginLeft: '15px'}}>JavaScript Engine</span>
                    </div>
                    <Editor
                        value={code}
                        onValueChange={c => setCode(c)}
                        highlight={c => highlight(c, languages.javascript, 'javascript')}
                        padding={15}
                        className="embedded-editor"
                        style={{
                            color: '#75a6f6ff',
                            backgroundColor: '#161616ff',
                        }}
                    />
                    <button 
                        className="practice-submit-btn" 
                        onClick={handleGrade} 
                        disabled={isGrading}
                    >
                        {isGrading ? 'Evaluating Time & Space complexity...' : 'Submit & Grade Code'}
                    </button>
                 </div>

                 {feedback && (
                     <div className="practice-feedback-panel">
                        <div style={{ display: 'flex', gap: '20px' }}>
                           <div className="feedback-metric">
                              ⏱️ Time: <span className="metric-badge">{feedback.timeComplexity}</span>
                           </div>
                           <div className="feedback-metric">
                              💾 Space: <span className="metric-badge">{feedback.spaceComplexity}</span>
                           </div>
                        </div>
                        <div style={{ background: 'rgba(0,0,0,0.3)', padding: '15px', borderRadius: '8px', borderLeft: '3px solid #f59e0b', fontSize: '0.95rem' }}>
                           <strong>Evaluation:</strong> {feedback.bugFeedback}
                        </div>
                        <div>
                           <h4 style={{ margin: '10px 0', color: '#10b981' }}>🌟 Optimal Solution:</h4>
                           <div className="feedback-optimized-code">
                               {feedback.optimizedCode}
                           </div>
                        </div>
                     </div>
                 )}
              </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AlgoVisualizer;

