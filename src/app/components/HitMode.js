'use client';

import { useState } from 'react';

export default function HitMode({ modeData, setModeData }) {
  const [isSimulating, setIsSimulating] = useState(false);
  const [currentRound, setCurrentRound] = useState(0);
  const [activePad, setActivePad] = useState(null);
  const [totalPads, setTotalPads] = useState(6);
  const [draggingPad, setDraggingPad] = useState(null);
  const [padPositions, setPadPositions] = useState({});
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const addRoundPad = () => {
    const newRound = (modeData.roundPads?.length || 0) + 1;
    const newRoundPad = { round: newRound, pad: 1 };
    setModeData({
      ...modeData,
      roundPads: [...(modeData.roundPads || []), newRoundPad]
    });
  };

  const updateRoundPad = (index, field, value) => {
    const updated = [...(modeData.roundPads || [])];
    updated[index] = { ...updated[index], [field]: parseInt(value) || 1 };
    setModeData({ ...modeData, roundPads: updated });
  };

  const deleteRoundPad = (index) => {
    const updated = (modeData.roundPads || []).filter((_, i) => i !== index);
    // Renumber rounds
    const renumbered = updated.map((rp, i) => ({ ...rp, round: i + 1 }));
    setModeData({ ...modeData, roundPads: renumbered });
  };

  const handleDragStart = (e, padNumber) => {
    if (isSimulating) return;
    setDraggingPad(padNumber);
    const rect = e.target.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (draggingPad === null) return;

    const container = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - container.left - dragOffset.x;
    const y = e.clientY - container.top - dragOffset.y;

    // Constrain within container bounds
    const maxX = container.width - 80; // 80px is pad width
    const maxY = container.height - 80;
    const constrainedX = Math.max(0, Math.min(x, maxX));
    const constrainedY = Math.max(0, Math.min(y, maxY));

    setPadPositions(prev => ({
      ...prev,
      [draggingPad]: { x: constrainedX, y: constrainedY }
    }));

    setDraggingPad(null);
  };

  const handleDropOnRound = (index) => {
    if (draggingPad !== null) {
      updateRoundPad(index, 'pad', draggingPad);
      setDraggingPad(null);
    }
  };

  const handleClickPad = (padNumber) => {
    if (!isSimulating) {
      // Add a new round with this pad
      const newRound = (modeData.roundPads?.length || 0) + 1;
      const newRoundPad = { round: newRound, pad: padNumber };
      setModeData({
        ...modeData,
        roundPads: [...(modeData.roundPads || []), newRoundPad]
      });
    }
  };

  const runSimulation = async () => {
    if (!modeData.roundPads || modeData.roundPads.length === 0 || isSimulating) return;

    setIsSimulating(true);
    
    for (let i = 0; i < modeData.roundPads.length; i++) {
      setCurrentRound(i);
      const roundPad = modeData.roundPads[i];
      
      // Show pad lighting up
      setActivePad(roundPad.pad);
      
      // Wait for light out duration
      const lightOutTime = modeData.lightOut?.mode === 'Hit' 
        ? 1000 // Default time for hit mode
        : (modeData.lightOut?.timeout || 3) * 1000;
      
      await new Promise(resolve => setTimeout(resolve, lightOutTime));
      
      // Turn off pad
      setActivePad(null);
      
      // Wait for delay before next pad
      const delayTime = modeData.lightDelay?.mode === 'None'
        ? 0
        : modeData.lightDelay?.mode === 'Fixed'
        ? (modeData.lightDelay?.delayTime || 0.5) * 1000
        : (Math.random() * ((modeData.lightDelay?.randomRange?.max || 1.5) - (modeData.lightDelay?.randomRange?.min || 0.3)) + (modeData.lightDelay?.randomRange?.min || 0.3)) * 1000;
      
      await new Promise(resolve => setTimeout(resolve, delayTime));
    }

    setIsSimulating(false);
    setCurrentRound(-1);
    setActivePad(null);
  };

  const saveTemplate = async () => {
    if (!modeData.roundPads || modeData.roundPads.length === 0) {
      alert('Add at least one round pad configuration before saving');
      return;
    }

    const templateData = {
      version: "1.0.0",
      type: "hit_mode_config",
      metadata: {
        name: modeData.metadata?.name || "Untitled Hit Mode Config",
        description: modeData.metadata?.description || "Hit mode training configuration",
        created_at: new Date().toISOString(),
        created_by: modeData.metadata?.author || "Admin"
      },
      configuration: {
        lightOut: {
          mode: modeData.lightOut?.mode || 'Hit',
          ...((modeData.lightOut?.mode === 'Hit' || modeData.lightOut?.mode === 'Hit or Timeout') && { hitCount: modeData.lightOut?.hitCount || 5 }),
          ...((modeData.lightOut?.mode === 'Timeout' || modeData.lightOut?.mode === 'Hit or Timeout') && { timeout: modeData.lightOut?.timeout || 3 })
        },
        lightDelay: {
          mode: modeData.lightDelay?.mode || 'None',
          ...(modeData.lightDelay?.mode === 'Fixed' && { delayTime: modeData.lightDelay?.delayTime || 0.5 }),
          ...(modeData.lightDelay?.mode === 'Random' && { randomRange: modeData.lightDelay?.randomRange || { min: 0.3, max: 1.5 } })
        },
        duration: {
          mode: modeData.duration?.mode || 'Hit',
          ...((modeData.duration?.mode === 'Hit' || modeData.duration?.mode === 'Hit or Timeout') && { hitCount: modeData.duration?.hitCount || 10 }),
          ...((modeData.duration?.mode === 'Timeout' || modeData.duration?.mode === 'Hit or Timeout') && { 
            timeoutDuration: modeData.duration?.timeoutDuration || { minutes: 0, seconds: 30 } 
          })
        },
        roundPads: modeData.roundPads
      }
    };

    try {
      const response = await fetch('http://localhost:3000/hit-mode/templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(templateData),
      });

      if (!response.ok) {
        throw new Error('Failed to save template');
      }

      const result = await response.json();
      alert(`Hit Mode template saved successfully! ID: ${result.data._id}`);
    } catch (error) {
      console.error('Error saving template:', error);
      alert('Failed to save template. Please try again.');
    }
  };

  const maxPadNumber = Math.max(...(modeData.roundPads || []).map(rp => rp.pad), totalPads);

  return (
    <div className="grid grid-cols-2 gap-6 h-[calc(100vh-230px)]">
      {/* Left Panel - Configuration */}
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex flex-col">
        <div className="bg-slate-900 px-4 py-3 border-b border-slate-700">
          <h2 className="text-lg font-semibold">Hit Mode Configuration</h2>
          <p className="text-sm text-slate-400">Configure hit mode training parameters</p>
        </div>
        <div className="flex-1 overflow-auto p-4 space-y-4">
          
          {/* Light Out Configuration */}
          <div className="bg-slate-900 p-4 rounded-lg border-2 border-green-500">
            <h3 className="text-sm font-semibold text-green-400 mb-3">Light Out Settings</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Mode</label>
                <select
                  value={modeData.lightOut?.mode || ''}
                  onChange={(e) => setModeData({ 
                    ...modeData, 
                    lightOut: { ...(modeData.lightOut || {}), mode: e.target.value }
                  })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-green-500"
                >
                  <option value="">กรุณาเลือกโหมด</option>
                  <option value="Hit">Hit (ดับเมื่อกด)</option>
                  <option value="Timeout">Timeout (ดับตามเวลา)</option>
                  <option value="Hit or Timeout">Hit or Timeout (กดหรือหมดเวลา)</option>
                </select>
              </div>
              {(modeData.lightOut?.mode === 'Hit' || modeData.lightOut?.mode === 'Hit or Timeout') && (
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Hit Count</label>
                  <input
                    type="number"
                    min="1"
                    value={modeData.lightOut?.hitCount || 5}
                    onChange={(e) => setModeData({ 
                      ...modeData, 
                      lightOut: { ...(modeData.lightOut || {}), hitCount: parseInt(e.target.value) || 5 }
                    })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-green-500"
                  />
                </div>
              )}
              {(modeData.lightOut?.mode === 'Timeout' || modeData.lightOut?.mode === 'Hit or Timeout') && (
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Timeout (seconds)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.1"
                    value={modeData.lightOut?.timeout || 3}
                    onChange={(e) => setModeData({ 
                      ...modeData, 
                      lightOut: { ...(modeData.lightOut || {}), timeout: parseFloat(e.target.value) || 3 }
                    })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-green-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Light Delay Configuration */}
          <div className="bg-slate-900 p-4 rounded-lg border-2 border-blue-500">
            <h3 className="text-sm font-semibold text-blue-400 mb-3">Light Delay Settings</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Mode</label>
                <select
                  value={modeData.lightDelay?.mode || ''}
                  onChange={(e) => setModeData({ 
                    ...modeData, 
                    lightDelay: { ...(modeData.lightDelay || {}), mode: e.target.value }
                  })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                >
                  <option value="">กรุณาเลือกโหมด</option>
                  <option value="None">None (ไม่มีดีเลย์)</option>
                  <option value="Fixed">Fixed (ค่าคงที่)</option>
                  <option value="Random">Random (สุ่ม)</option>
                </select>
              </div>
              {modeData.lightDelay?.mode === 'Fixed' && (
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Delay Time (seconds)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={modeData.lightDelay?.delayTime || 0.5}
                    onChange={(e) => setModeData({ 
                      ...modeData, 
                      lightDelay: { ...(modeData.lightDelay || {}), delayTime: parseFloat(e.target.value) || 0.5 }
                    })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}
              {modeData.lightDelay?.mode === 'Random' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Min (seconds)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={modeData.lightDelay.randomRange?.min || 0.3}
                      onChange={(e) => setModeData({ 
                        ...modeData, 
                        lightDelay: { 
                          ...(modeData.lightDelay || {}), 
                          randomRange: { 
                            ...(modeData.lightDelay?.randomRange || {}), 
                            min: parseFloat(e.target.value) || 0.3 
                          }
                        }
                      })}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Max (seconds)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={modeData.lightDelay.randomRange?.max || 1.5}
                      onChange={(e) => setModeData({ 
                        ...modeData, 
                        lightDelay: { 
                          ...(modeData.lightDelay || {}), 
                          randomRange: { 
                            ...(modeData.lightDelay?.randomRange || {}), 
                            max: parseFloat(e.target.value) || 1.5 
                          }
                        }
                      })}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Duration Configuration */}
          <div className="bg-slate-900 p-4 rounded-lg border-2 border-purple-500">
            <h3 className="text-sm font-semibold text-purple-400 mb-3">Duration Settings</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Mode</label>
                <select
                  value={modeData.duration?.mode || ''}
                  onChange={(e) => setModeData({ 
                    ...modeData, 
                    duration: { ...(modeData.duration || {}), mode: e.target.value }
                  })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-purple-500"
                >
                  <option value="">กรุณาเลือกโหมด</option>
                  <option value="Hit">Hit (จำนวนครั้ง)</option>
                  <option value="Timeout">Timeout (จำกัดเวลา)</option>
                  <option value="Hit or Timeout">Hit or Timeout (ครั้งหรือเวลา)</option>
                </select>
              </div>
              {(modeData.duration?.mode === 'Hit' || modeData.duration?.mode === 'Hit or Timeout') && (
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Total Hit Count</label>
                  <input
                    type="number"
                    min="1"
                    value={modeData.duration?.hitCount || 10}
                    onChange={(e) => setModeData({ 
                      ...modeData, 
                      duration: { ...(modeData.duration || {}), hitCount: parseInt(e.target.value) || 10 }
                    })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
              )}
              {(modeData.duration?.mode === 'Timeout' || modeData.duration?.mode === 'Hit or Timeout') && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Minutes</label>
                    <input
                      type="number"
                      min="0"
                      value={modeData.duration.timeoutDuration?.minutes || 0}
                      onChange={(e) => setModeData({ 
                        ...modeData, 
                        duration: { 
                          ...(modeData.duration || {}), 
                          timeoutDuration: { 
                            ...(modeData.duration?.timeoutDuration || {}), 
                            minutes: parseInt(e.target.value) || 0 
                          }
                        }
                      })}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Seconds</label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={modeData.duration.timeoutDuration?.seconds || 30}
                      onChange={(e) => setModeData({ 
                        ...modeData, 
                        duration: { 
                          ...(modeData.duration || {}), 
                          timeoutDuration: { 
                            ...(modeData.duration?.timeoutDuration || {}), 
                            seconds: parseInt(e.target.value) || 30 
                          }
                        }
                      })}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Round Pads Configuration */}
          <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-semibold text-yellow-400">Round Pads ({modeData.roundPads?.length || 0})</h3>
              <div className="flex gap-2 items-center">
                <div className="flex items-center gap-1">
                  <label className="text-xs text-slate-400">Total Pads:</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={totalPads}
                    onChange={(e) => setTotalPads(parseInt(e.target.value) || 6)}
                    className="w-16 px-2 py-1 bg-slate-800 border border-slate-600 rounded text-xs focus:outline-none focus:border-yellow-500"
                  />
                </div>
                <button
                  onClick={addRoundPad}
                  className="px-3 py-1 bg-yellow-600 hover:bg-yellow-700 rounded text-xs font-medium transition-colors"
                >
                  + Add Round
                </button>
              </div>
            </div>
            <div className="space-y-2 max-h-60 overflow-auto">
              {(!modeData.roundPads || modeData.roundPads.length === 0) ? (
                <div className="text-center text-slate-500 text-xs py-4">
                  No round pads configured. Click &quot;Add Round&quot; to start.
                </div>
              ) : (
                modeData.roundPads.map((rp, index) => (
                  <div key={index} className="flex items-center gap-2 bg-slate-800 p-2 rounded border border-slate-600">
                    <div className="flex-1 grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-slate-400">Round</label>
                        <input
                          type="number"
                          value={rp.round}
                          readOnly
                          className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded text-xs text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400">Pad #</label>
                        <input
                          type="number"
                          min="1"
                          value={rp.pad}
                          onChange={(e) => updateRoundPad(index, 'pad', e.target.value)}
                          className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded text-xs focus:outline-none focus:border-yellow-500"
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => deleteRoundPad(index)}
                      className="p-1 bg-red-700 hover:bg-red-600 rounded text-xs"
                      title="Delete"
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Metadata */}
          <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
            <h3 className="text-sm font-semibold text-blue-400 mb-3">Template Metadata</h3>
            <div className="space-y-2 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Name</label>
                <input
                  type="text"
                  value={modeData.metadata?.name || ''}
                  onChange={(e) => setModeData({ 
                    ...modeData, 
                    metadata: { ...(modeData.metadata || {}), name: e.target.value }
                  })}
                  placeholder="Hit Mode Training"
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Description</label>
                <input
                  type="text"
                  value={modeData.metadata?.description || ''}
                  onChange={(e) => setModeData({ 
                    ...modeData, 
                    metadata: { ...(modeData.metadata || {}), description: e.target.value }
                  })}
                  placeholder="Quick reaction training session"
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Author</label>
                <input
                  type="text"
                  value={modeData.metadata?.author || ''}
                  onChange={(e) => setModeData({ 
                    ...modeData, 
                    metadata: { ...(modeData.metadata || {}), author: e.target.value }
                  })}
                  placeholder="Trainer Name"
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Visualization */}
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex flex-col">
        <div className="bg-slate-900 px-4 py-3 border-b border-slate-700 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold">Hit Mode Visualization</h2>
            <p className="text-sm text-slate-400">Preview your hit mode configuration</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={saveTemplate}
              disabled={!modeData.roundPads || modeData.roundPads.length === 0}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded text-sm font-medium transition-colors"
            >
              Save Template
            </button>
            <button
              onClick={runSimulation}
              disabled={!modeData.roundPads || modeData.roundPads.length === 0 || isSimulating}
              className="px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded text-sm font-medium transition-colors"
            >
              {isSimulating ? 'Running...' : 'Run Simulation'}
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-6">
          <div className="space-y-6">
            
            {/* Current Round Indicator */}
            {isSimulating && currentRound >= 0 && (
              <div className="p-4 rounded-lg bg-gradient-to-r from-purple-900 to-blue-900 border border-purple-500">
                <div className="flex items-center justify-between">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    Current Round
                  </div>
                  <div className="text-2xl font-bold text-white animate-pulse">
                    Round {currentRound + 1} / {modeData.roundPads?.length || 0}
                  </div>
                  <div className="text-xs text-slate-400">
                    Pad #{modeData.roundPads?.[currentRound]?.pad}
                  </div>
                </div>
              </div>
            )}

            {/* Configuration Summary */}
            <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
              <h3 className="text-sm font-semibold text-blue-400 mb-3">Configuration Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Light Out:</span>
                  <span className="text-white font-semibold">
                    {modeData.lightOut?.mode || 'Hit'}
                    {modeData.lightOut?.mode === 'Hit' && ` (${modeData.lightOut?.hitCount || 5} hits)`}
                    {modeData.lightOut?.mode === 'Timeout' && ` (${modeData.lightOut?.timeout || 3}s)`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Light Delay:</span>
                  <span className="text-white font-semibold">
                    {modeData.lightDelay?.mode || 'None'}
                    {modeData.lightDelay?.mode === 'Fixed' && ` (${modeData.lightDelay?.delayTime || 0.5}s)`}
                    {modeData.lightDelay?.mode === 'Random' && ` (${modeData.lightDelay?.randomRange?.min || 0.3}s - ${modeData.lightDelay?.randomRange?.max || 1.5}s)`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Duration:</span>
                  <span className="text-white font-semibold">
                    {modeData.duration?.mode || 'Hit'}
                    {modeData.duration?.mode === 'Hit' && ` (${modeData.duration?.hitCount || 10} total hits)`}
                    {modeData.duration?.mode === 'Timeout' && ` (${modeData.duration?.timeoutDuration?.minutes || 0}m ${modeData.duration?.timeoutDuration?.seconds || 30}s)`}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-700">
                  <span className="text-slate-400">Total Rounds:</span>
                  <span className="text-yellow-400 font-bold">{modeData.roundPads?.length || 0}</span>
                </div>
              </div>
            </div>

            {/* Pads Visualization */}
            <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
              <div className="mb-3">
                <h3 className="text-sm font-semibold text-purple-400">Pads Visualization ({maxPadNumber} pads)</h3>
                <p className="text-xs text-slate-500 mt-1">Drag pads to position them freely, click to add to sequence</p>
              </div>
              <div 
                className="relative bg-slate-950 rounded-lg border-2 border-dashed border-slate-600 min-h-[400px]"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              >
                {Array.from({ length: maxPadNumber }, (_, i) => i + 1).map((padNumber) => {
                  const isActive = activePad === padNumber;
                  const roundsUsingPad = (modeData.roundPads || []).filter(rp => rp.pad === padNumber).length;
                  const isDragging = draggingPad === padNumber;
                  
                  // Get position or use default grid position
                  const position = padPositions[padNumber] || {
                    x: ((padNumber - 1) % 3) * 120 + 20,
                    y: Math.floor((padNumber - 1) / 3) * 120 + 20
                  };
                  
                  return (
                    <div 
                      key={padNumber} 
                      className="absolute flex flex-col items-center"
                      style={{
                        left: `${position.x}px`,
                        top: `${position.y}px`,
                        opacity: isDragging ? 0.5 : 1
                      }}
                    >
                      <div
                        draggable={!isSimulating}
                        onDragStart={(e) => handleDragStart(e, padNumber)}
                        onClick={() => handleClickPad(padNumber)}
                        className={`w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold border-4 transition-all duration-300 ${
                          isActive
                            ? 'bg-yellow-500 border-yellow-300 text-black shadow-lg shadow-yellow-500/50 animate-pulse scale-125'
                            : isDragging
                            ? 'bg-blue-600 border-blue-400 text-white cursor-grabbing'
                            : roundsUsingPad > 0
                            ? 'bg-slate-700 border-slate-500 text-slate-300 cursor-grab hover:scale-110'
                            : 'bg-slate-800 border-slate-700 text-slate-600 cursor-grab hover:scale-110'
                        } ${!isSimulating ? 'hover:shadow-lg' : ''}`}
                      >
                        {padNumber}
                      </div>
                      <div className="text-xs text-slate-400 mt-2 text-center w-20">
                        {isDragging ? 'Dragging...' : roundsUsingPad > 0 ? `${roundsUsingPad} round${roundsUsingPad > 1 ? 's' : ''}` : 'Click/Drag'}
                      </div>
                      {isActive && (
                        <div className="text-xs text-yellow-400 font-bold mt-1 animate-bounce">
                          ACTIVE
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Round Sequence Preview */}
            {modeData.roundPads && modeData.roundPads.length > 0 && (
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <h3 className="text-sm font-semibold text-yellow-400 mb-3">Round Sequence</h3>
                <div className="space-y-2">
                  {modeData.roundPads.map((rp, index) => (
                    <div
                      key={index}
                      onDragOver={handleDragOver}
                      onDrop={() => handleDropOnRound(index)}
                      className={`flex items-center justify-between p-3 rounded border-l-4 transition-all ${
                        isSimulating && currentRound === index
                          ? 'bg-purple-900/50 border-purple-400 shadow-lg'
                          : isSimulating && currentRound > index
                          ? 'bg-slate-800 border-green-500 opacity-60'
                          : draggingPad !== null
                          ? 'bg-slate-800 border-slate-600 hover:border-blue-400 hover:bg-slate-700'
                          : 'bg-slate-800 border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-yellow-300">
                          Round {rp.round}
                        </span>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
                          isSimulating && currentRound === index && activePad === rp.pad
                            ? 'bg-yellow-500 border-yellow-300 text-black'
                            : 'bg-slate-700 border-slate-600 text-slate-300'
                        }`}>
                          {rp.pad}
                        </div>
                      </div>
                      {isSimulating && currentRound === index && (
                        <span className="text-xs bg-purple-500 text-white px-2 py-1 rounded-full font-bold animate-bounce">
                          ► EXECUTING
                        </span>
                      )}
                      {isSimulating && currentRound > index && (
                        <span className="text-xs bg-green-500 text-white px-2 py-1 rounded-full font-bold">
                          ✓ DONE
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(!modeData.roundPads || modeData.roundPads.length === 0) && (
              <div className="flex items-center justify-center h-64 text-slate-500">
                Add round pads configuration to see visualization
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
