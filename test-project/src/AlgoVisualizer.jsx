import { useState, useEffect, useRef } from 'react';
import './AlgoVisualizer.css';

const ALGORITHMS = [
  { id: 'sliding-window', name: 'Sliding Window', icon: '🪟', description: 'Technique for tracking a subset of data over an array.' },
  { id: 'two-pointers', name: 'Two Pointers', icon: '🎯', description: 'Using two indices to scan an array from different ends or speeds.' },
  { id: 'bfs', name: 'BFS', icon: '🕸️', description: 'Breadth-First Search: Explore level by level.' },
  { id: 'dfs', name: 'DFS', icon: '🌲', description: 'Depth-First Search: Explore branch by branch.' }
];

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
  ]
};

const AlgoVisualizer = ({ onBack }) => {
  const [selectedAlgo, setSelectedAlgo] = useState(null);
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [history, setHistory] = useState([]);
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
    currentLine: 0,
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
        array: [1, 2, 3, 4, 6, 8, 9],
        left: 0,
        right: 6,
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
    }
  };

  const handleAlgoSelect = (algo) => {
    setSelectedAlgo(algo);
    resetViz(algo.id);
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
        
        if (left >= right) {
            setIsPlaying(false);
            return { ...prev, message: "No pair found", currentLine: 10 };
        }

        // Granular state machine for Two Pointers
        if (currentLine === 1 || currentLine === 9) {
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
                return { ...prev, currentLine: 5, message: `Match Found! ${sum} === ${target}` };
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
      <div className="array-container">
        {data.array.map((val, idx) => {
          const isLeft = selectedAlgo?.id === 'two-pointers' && idx === data.left;
          const isRight = selectedAlgo?.id === 'two-pointers' && idx === data.right;
          const isWindow = selectedAlgo?.id === 'sliding-window' && idx >= data.left && idx <= data.right;
          
          return (
            <div 
              key={idx} 
              className={`array-element ${isWindow ? 'active' : ''} ${isLeft || isRight ? 'highlight' : ''}`}
            >
              {val}
              {selectedAlgo?.id === 'two-pointers' && idx === data.left && (
                <div className="pointer pointer-left">L<div className="pointer-arrow" /></div>
              )}
              {selectedAlgo?.id === 'two-pointers' && idx === data.right && (
                <div className="pointer pointer-right">R<div className="pointer-arrow" /></div>
              )}
            </div>
          );
        })}
        {selectedAlgo?.id === 'sliding-window' && (
           <div 
             className="window-overlay" 
             style={{ 
               left: `calc(50% - ${(data.array.length * 72) / 2}px + ${data.left * 72}px)`,
               width: `${(data.right - data.left + 1) * 72 - 12}px`
             }}
           />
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
          {ALGORITHMS.map(algo => (
            <div 
              key={algo.id} 
              className="algo-menu-card"
              onClick={() => handleAlgoSelect(algo)}
            >
              <span className="icon">{algo.icon}</span>
              <h3>{algo.name}</h3>
              <p>{algo.description}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="algo-display-area">
          <div className="viz-panel">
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
        </div>
      )}
    </div>
  );
};

export default AlgoVisualizer;
