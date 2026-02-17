'use client';

import { useState } from 'react';
import PatternMode from './components/PatternMode';
import HitMode from './components/HitMode';
import TemplateList from './components/TemplateList';

export default function Home() {
  // Mode Selection
  const [currentMode, setCurrentMode] = useState('pattern'); // 'pattern', 'hit', or 'templates'

  // Pattern Mode State
  const [patternMode, setPatternMode] = useState({
    padCount: 6,
    commands: [],
    workflowSettings: {
      initialSequenceLength: 1,
      maxSequenceLength: 10,
      stepTimingMs: 400,
      showPatternDurationMs: 700,
      inputTimeoutMs: 4000
    },
    metadata: {
      name: 'My Workflow',
      description: '',
      author: '',
      version: '1.0.0',
      createdDate: new Date().toISOString().split('T')[0]
    },
    isRunning: false,
    currentCommandIndex: -1,
    activePadIndex: -1,
    highlightedPads: new Set(),
    newCommand: {
      sequence: '',
      description: ''
    },
    editingIndex: null
  });

  // Hit Mode State (Placeholder)
  const [hitMode, setHitMode] = useState({
    enabled: true
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white">
      {/* Header */}
      <header className="bg-slate-950 border-b border-slate-700 p-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold">Flexipad Customizer</h1>
              <p className="text-sm text-slate-400">การออกแบบ และปรับใช้แผนการฝึกซ้อม</p>
            </div>
          </div>
          
          {/* Mode Selector Tabs */}
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentMode('pattern')}
              className={`px-6 py-2 rounded-t-lg font-medium transition-colors ${
                currentMode === 'pattern'
                  ? 'bg-slate-800 text-white border-t-2 border-x-2 border-blue-500'
                  : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              📐 Pattern Mode
            </button>
            <button
              onClick={() => setCurrentMode('templates')}
              className={`px-6 py-2 rounded-t-lg font-medium transition-colors ${
                currentMode === 'templates'
                  ? 'bg-slate-800 text-white border-t-2 border-x-2 border-blue-500'
                  : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              📋 Templates
            </button>
            <button
              onClick={() => setCurrentMode('hit')}
              className={`px-6 py-2 rounded-t-lg font-medium transition-colors ${
                currentMode === 'hit'
                  ? 'bg-slate-800 text-white border-t-2 border-x-2 border-blue-500'
                  : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              🎯 Hit Mode
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6">
        {currentMode === 'pattern' && (
          <PatternMode modeData={patternMode} setModeData={setPatternMode} />
        )}
        {currentMode === 'templates' && (
          <TemplateList />
        )}
        {currentMode === 'hit' && (
          <HitMode modeData={hitMode} setModeData={setHitMode} />
        )}
      </main>
    </div>
  );
}
