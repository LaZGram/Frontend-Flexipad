'use client';

import { useState, useRef } from 'react';

export default function PatternMode({ modeData, setModeData }) {
  const [draggedPad, setDraggedPad] = useState(null);
  const [padPositions, setPadPositions] = useState({});
  const padAreaRef = useRef(null);

  const handleDragStart = (padIndex, e) => {
    setDraggedPad(padIndex);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (draggedPad === null || !padAreaRef.current) return;

    const rect = padAreaRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - 40; // 40 is half of pad width (80px)
    const y = e.clientY - rect.top - 40; // 40 is half of pad height (80px)

    // Constrain within bounds
    const maxX = rect.width - 80;
    const maxY = rect.height - 80;
    const constrainedX = Math.max(0, Math.min(x, maxX));
    const constrainedY = Math.max(0, Math.min(y, maxY));

    setPadPositions({
      ...padPositions,
      [draggedPad]: { x: constrainedX, y: constrainedY }
    });
    setDraggedPad(null);
  };

  const resetPadPositions = () => {
    setPadPositions({});
  };

  const getDefaultPosition = (index, total) => {
    // Calculate default grid position
    const cols = total <= 4 ? 2 : total <= 6 ? 3 : total <= 9 ? 3 : 4;
    const row = Math.floor(index / cols);
    const col = index % cols;
    const spacing = 120;
    const offsetX = 20;
    const offsetY = 20;
    return {
      x: offsetX + col * spacing,
      y: offsetY + row * spacing
    };
  };

  const addOrUpdateCommand = () => {
    if (!modeData.newCommand.sequence.trim()) {
      alert('Sequence is required');
      return;
    }

    const sequenceArray = modeData.newCommand.sequence
      .split(',')
      .map(p => parseInt(p.trim()))
      .filter(p => !isNaN(p) && p >= 1 && p <= modeData.padCount)
      .map(p => p - 1);

    if (sequenceArray.length === 0) {
      alert(`Invalid sequence. Use comma-separated pad numbers between 1 and ${modeData.padCount} (e.g., 1,2,3)`);
      return;
    }

    const commandObj = {
      id: modeData.editingIndex !== null ? modeData.commands[modeData.editingIndex].id : modeData.commands.length + 1,
      sequence: sequenceArray,
      description: modeData.newCommand.description || `Command ${modeData.commands.length + 1}`
    };

    if (modeData.editingIndex !== null) {
      const updated = [...modeData.commands];
      updated[modeData.editingIndex] = commandObj;
      setModeData({ ...modeData, commands: updated, editingIndex: null, newCommand: { sequence: '', description: '' } });
    } else {
      setModeData({ ...modeData, commands: [...modeData.commands, commandObj], newCommand: { sequence: '', description: '' } });
    }
  };

  const editCommand = (index) => {
    const command = modeData.commands[index];
    setModeData({
      ...modeData,
      newCommand: {
        sequence: command.sequence.map(p => p + 1).join(','),
        description: command.description
      },
      editingIndex: index
    });
  };

  const deleteCommand = (index) => {
    const updated = modeData.commands.filter((_, i) => i !== index);
    const renumbered = updated.map((c, i) => ({ ...c, id: i + 1 }));
    setModeData({ ...modeData, commands: renumbered });
  };

  const moveCommand = (index, direction) => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === modeData.commands.length - 1)) {
      return;
    }
    const updated = [...modeData.commands];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    const renumbered = updated.map((c, i) => ({ ...c, id: i + 1 }));
    setModeData({ ...modeData, commands: renumbered });
  };

  const runSample = async () => {
    if (modeData.commands.length === 0 || modeData.isRunning) return;

    setModeData({
      ...modeData,
      isRunning: true,
      currentCommandIndex: -1,
      activePadIndex: -1,
      highlightedPads: new Set()
    });

    for (let cmdIndex = 0; cmdIndex < modeData.commands.length; cmdIndex++) {
      setModeData(prev => ({ ...prev, currentCommandIndex: cmdIndex }));
      const command = modeData.commands[cmdIndex];
      
      for (let padIdx = 0; padIdx < command.sequence.length; padIdx++) {
        const padNumber = command.sequence[padIdx];
        
        // Activate the pad
        setModeData(prev => ({ 
          ...prev, 
          activePadIndex: padNumber,
          highlightedPads: new Set([...prev.highlightedPads, padNumber])
        }));
        
        // Wait for the step timing
        await new Promise(resolve => setTimeout(resolve, modeData.workflowSettings.stepTimingMs));
        
        // Deactivate the pad briefly to reset animation (especially for repeated pads)
        setModeData(prev => ({ 
          ...prev, 
          activePadIndex: -1
        }));
        
        // Small delay to let animation reset (1000ms)
        await new Promise(resolve => setTimeout(resolve, modeData.workflowSettings.inputTimeoutMs));
      }

      // Clear all highlights after command completes
      setModeData(prev => ({ 
        ...prev, 
        activePadIndex: -1,
        highlightedPads: new Set()
      }));
      
      await new Promise(resolve => setTimeout(resolve, modeData.workflowSettings.showPatternDurationMs));
    }

    setModeData(prev => ({
      ...prev,
      isRunning: false,
      currentCommandIndex: -1,
      activePadIndex: -1,
      highlightedPads: new Set()
    }));
  };

  const saveTemplate = async () => {
    if (modeData.commands.length === 0) {
      alert('Add at least one command before saving');
      return;
    }

    const levelPatterns = modeData.commands.map((cmd) => ({
      level: cmd.id,
      pattern: cmd.sequence,
      description: cmd.description
    }));

    const templateData = {
      mode: 'pattern',
      padIncrementPerLevel: 1,
      mistakeBehavior: 'continue',
      levelPatterns: levelPatterns,
      patternSettings: {
        initialSequenceLength: modeData.workflowSettings.initialSequenceLength || 1,
        maxSequenceLength: modeData.workflowSettings.maxSequenceLength || 10,
        stepTimingMs: modeData.workflowSettings.stepTimingMs,
        showPatternDurationMs: modeData.workflowSettings.showPatternDurationMs || 700,
        inputTimeoutMs: modeData.workflowSettings.inputTimeoutMs || 4000
      },
      gameSettings: {
        soundEnabled: true,
        vibrationEnabled: true,
        repeatCount: 1
      },
      metadata: modeData.metadata
    };

    try {
      const response = await fetch('http://localhost:3000/pattern-mode/templates', {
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
      alert(`Template saved successfully! ID: ${result.id}`);
    } catch (error) {
      console.error('Error saving template:', error);
      alert('Failed to save template. Please try again.');
    }
  };

  return (
    <div className="grid grid-cols-2 gap-6 h-[calc(100vh-230px)]">
      {/* Left Panel - Workflow Definition */}
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex flex-col">
        <div className="bg-slate-900 px-4 py-3 border-b border-slate-700">
          <h2 className="text-lg font-semibold">การกำหนดรูปแบบลำดับการฝึก</h2>
          <p className="text-sm text-slate-400">กำหนดค่าแผ่นรับสัญญาณ และชุดคำสั่ง</p>
        </div>
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {/* Pad Count Configuration */}
          <div className="bg-slate-900 p-4 rounded-lg border-2 border-blue-500">
            <h3 className="text-sm font-semibold text-blue-400 mb-3">การตั้งค่าอุปกรณ์รับสัญญาณ</h3>
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                จำนวน (1-6) ตัว
              </label>
              <input
                type="number"
                min="1"
                max="6"
                value={modeData.padCount}
                onChange={(e) => setModeData({ ...modeData, padCount: Math.max(1, Math.min(6, parseInt(e.target.value) || 1)) })}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
              />
              <p className="text-xs text-slate-500 mt-1">
                กำหนดจำนวนอุปกรณ์รับสัญญาณที่ต้องการแสดงผล
              </p>
            </div>
          </div>

          {/* Add Command Form */}
          <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
            <h3 className="text-sm font-semibold text-blue-400 mb-3">
              {modeData.editingIndex !== null ? 'แก้ไขชุดคำสั่ง' : 'เพิ่มชุดคำสั่ง'}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  ลำดับอุปกรณ์รับสัญญาณ (1 ถึง {modeData.padCount})
                </label>
                <input
                  type="text"
                  value={modeData.newCommand.sequence}
                  onChange={(e) => setModeData({ ...modeData, newCommand: { ...modeData.newCommand, sequence: e.target.value } })}
                  placeholder={`เช่น 1,2,3`}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">คำอธิบายชุดคำสั่ง</label>
                <input
                  type="text"
                  value={modeData.newCommand.description}
                  onChange={(e) => setModeData({ ...modeData, newCommand: { ...modeData.newCommand, description: e.target.value } })}
                  placeholder="คำอธิบายชุดคำสั่ง (ไม่บังคับ)"
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={addOrUpdateCommand}
                  className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium transition-colors"
                >
                  {modeData.editingIndex !== null ? 'แก้ไขชุดคำสั่ง' : 'เพิ่มชุดคำสั่ง'}
                </button>
                {modeData.editingIndex !== null && (
                  <button
                    onClick={() => setModeData({ ...modeData, editingIndex: null, newCommand: { sequence: '', description: '' } })}
                    className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm font-medium transition-colors"
                  >
                    ยกเลิก
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Commands List */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-blue-400">
              ชุดคำสั่ง ({modeData.commands.length})
            </h3>
            {modeData.commands.length === 0 ? (
              <div className="bg-slate-900 p-4 rounded-lg text-center text-slate-500 text-sm">
                ยังไม่มีการเพิ่มชุดคำสั่งในขณะนี้ โปรดสร้างชุดคำสั่งแรกของคุณที่ด้านบน
              </div>
            ) : (
              modeData.commands.map((command, index) => (
                <div
                  key={command.id}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    modeData.currentCommandIndex === index
                      ? 'bg-yellow-900/50 border-yellow-500 scale-105 shadow-lg'
                      : 'bg-slate-900 border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-blue-300">
                      เลเวล {command.id}
                    </span>
                    <div className="flex items-center gap-2">
                      {modeData.currentCommandIndex === index && (
                        <span className="text-xs bg-yellow-500 text-black px-2 py-1 rounded-full font-bold animate-pulse">
                          EXECUTING
                        </span>
                      )}
                      <div className="flex gap-1">
                        <button
                          onClick={() => moveCommand(index, 'up')}
                          disabled={index === 0}
                          className="p-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 rounded text-xs"
                          title="Move up"
                        >
                          ▲
                        </button>
                        <button
                          onClick={() => moveCommand(index, 'down')}
                          disabled={index === modeData.commands.length - 1}
                          className="p-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 rounded text-xs"
                          title="Move down"
                        >
                          ▼
                        </button>
                        <button
                          onClick={() => editCommand(index)}
                          className="p-1 bg-blue-700 hover:bg-blue-600 rounded text-xs"
                          title="Edit"
                        >
                          ✎
                        </button>
                        <button
                          onClick={() => deleteCommand(index)}
                          className="p-1 bg-red-700 hover:bg-red-600 rounded text-xs"
                          title="Delete"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="text-sm mb-1">
                    Sequence: <span className="font-mono text-green-400">[{command.sequence.map(p => p + 1).join(' → ')}]</span>
                  </div>
                  <div className="text-xs text-slate-400">{command.description}</div>
                </div>
              ))
            )}
          </div>

          {/* Workflow Settings */}
          <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
            <h3 className="text-sm font-semibold text-blue-400 mb-3">ตั้งค่ารูปแบบการฝึก</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">เวลาระหว่างอุปกรณ์รับสัญญาณ (มิลลิวินาที)</label>
                <input
                  type="number"
                  value={modeData.workflowSettings.stepTimingMs}
                  onChange={(e) => setModeData({ ...modeData, workflowSettings: { ...modeData.workflowSettings, stepTimingMs: parseInt(e.target.value) || 400 } })}
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">เวลาแต่ละเลเวล (มิลลิวินาที)</label>
                <input
                  type="number"
                  value={modeData.workflowSettings.showPatternDurationMs}
                  onChange={(e) => setModeData({ ...modeData, workflowSettings: { ...modeData.workflowSettings, showPatternDurationMs: parseInt(e.target.value) || 700 } })}
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">กำหนดเวลาตอบสนอง (มิลลิวินาที)</label>
                <input
                  type="number"
                  value={modeData.workflowSettings.inputTimeoutMs}
                  onChange={(e) => setModeData({ ...modeData, workflowSettings: { ...modeData.workflowSettings, inputTimeoutMs: parseInt(e.target.value) || 4000 } })}
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              {/* <div>
                <label className="text-slate-400 block mb-1">Initial Sequence Length</label>
                <input
                  type="number"
                  value={modeData.workflowSettings.initialSequenceLength || 1}
                  onChange={(e) => setModeData({ ...modeData, workflowSettings: { ...modeData.workflowSettings, initialSequenceLength: parseInt(e.target.value) || 1 } })}
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Max Sequence Length</label>
                <input
                  type="number"
                  value={modeData.workflowSettings.maxSequenceLength}
                  onChange={(e) => setModeData({ ...modeData, workflowSettings: { ...modeData.workflowSettings, maxSequenceLength: parseInt(e.target.value) || 10 } })}
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div> */}
            </div>
          </div>

          {/* Metadata */}
          <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
            <h3 className="text-sm font-semibold text-blue-400 mb-3">ข้อมูลพื้นฐาน</h3>
            <div className="space-y-2 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">ชื่อแผนการฝึก</label>
                <input
                  type="text"
                  value={modeData.metadata.name}
                  onChange={(e) => setModeData({ ...modeData, metadata: { ...modeData.metadata, name: e.target.value } })}
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">คำอธิบายรายละเอียด</label>
                <input
                  type="text"
                  value={modeData.metadata.description}
                  onChange={(e) => setModeData({ ...modeData, metadata: { ...modeData.metadata, description: e.target.value } })}
                  placeholder="คำอธิบายรูปแบบการฝึก"
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">ผู้จัดทำ</label>
                <input
                  type="text"
                  value={modeData.metadata.author}
                  onChange={(e) => setModeData({ ...modeData, metadata: { ...modeData.metadata, author: e.target.value } })}
                  placeholder="ชื่อผู้จัดทำ"
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Pad Visualization */}
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex flex-col">
        <div className="bg-slate-900 px-4 py-3 border-b border-slate-700 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold">ตัวแสดงภาพลำดับการกดแพด</h2>
            <p className="text-sm text-slate-400">การแสดงภาพการทำงานของระบบ</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={saveTemplate}
              disabled={modeData.commands.length === 0}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded text-sm font-medium transition-colors"
            >
              บันทึกรูปแบบการฝึก
            </button>
            <button
              onClick={runSample}
              disabled={modeData.commands.length === 0 || modeData.isRunning}
              className="px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded text-sm font-medium transition-colors"
            >
              {modeData.isRunning ? 'กำลังดำเนินการ...' : 'ทดลองเล่นตัวอย่าง'}
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-6">
          <div className="space-y-8">
            {/* Current Level Indicator - Always Visible */}
            <div className={`p-3 rounded-lg border transition-all ${
              modeData.isRunning && modeData.currentCommandIndex >= 0
                ? 'bg-gradient-to-r from-purple-900 to-blue-900 border-purple-500 shadow-lg'
                : 'bg-slate-900 border-slate-700'
            }`}>
              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                  {modeData.isRunning && modeData.currentCommandIndex >= 0 ? 'กำลังดำเนินการอยู่' : 'สถานะของเลเวล'}
                </div>
                <div className={`text-2xl font-bold ${
                  modeData.isRunning && modeData.currentCommandIndex >= 0
                    ? 'text-white animate-pulse'
                    : 'text-slate-500'
                }`}>
                  {modeData.isRunning && modeData.currentCommandIndex >= 0 
                    ? `Level ${modeData.currentCommandIndex + 1}` 
                    : modeData.commands.length > 0 ? 'พร้อม' : 'ไม่มีเลเวล'}
                </div>
                <div className="text-xs text-slate-400">
                  {modeData.commands.length > 0 
                    ? `${modeData.isRunning && modeData.currentCommandIndex >= 0 ? `${modeData.currentCommandIndex + 1} /` : 'Total:'} ${modeData.commands.length}`
                    : '—'}
                </div>
              </div>
            </div>

            <div className="bg-slate-900 p-6 rounded-lg border border-slate-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-purple-400">
                  Pads ({modeData.padCount})
                </h3>
                <button
                  onClick={resetPadPositions}
                  className="px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs font-medium transition-colors"
                >
                  รีเซ็ตตำแหน่ง
                </button>
              </div>
              <div 
                ref={padAreaRef}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                className="relative w-full h-[400px] bg-slate-800 rounded-lg border-2 border-dashed border-slate-600"
              >
                {Array.from({ length: modeData.padCount }, (_, i) => i).map((padIndex) => {
                  const isActive = modeData.activePadIndex === padIndex;
                  const isHighlighted = modeData.highlightedPads.has(padIndex);
                  const displayNumber = padIndex + 1;
                  const position = padPositions[padIndex] || getDefaultPosition(padIndex, modeData.padCount);
                  
                  return (
                    <div
                      key={padIndex}
                      draggable
                      onDragStart={(e) => handleDragStart(padIndex, e)}
                      style={{
                        position: 'absolute',
                        left: `${position.x}px`,
                        top: `${position.y}px`,
                        cursor: 'move'
                      }}
                      className={`transition-all duration-300 ${
                        isActive
                          ? 'scale-125'
                          : isHighlighted
                          ? 'scale-110'
                          : 'scale-100'
                      }`}
                    >
                      <div
                        className={`w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold border-4 transition-all duration-300 ${
                          isActive
                            ? 'bg-yellow-500 border-yellow-300 text-black shadow-lg shadow-yellow-500/50 animate-pulse'
                            : isHighlighted
                            ? 'bg-green-600 border-green-400 text-white shadow-lg shadow-green-500/50'
                            : 'bg-slate-700 border-slate-600 text-slate-300'
                        }`}
                      >
                        {displayNumber}
                      </div>
                      {isActive && (
                        <div className="absolute inset-0 rounded-full bg-yellow-400 animate-ping opacity-75"></div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Execution Info */}
            {modeData.commands.length > 0 && (
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <h3 className="text-sm font-semibold text-purple-400 mb-3">
                  สถานะการทำงาน
                </h3>
                <div className="text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">ชุดคำสั่งของรูปแบบทั้งหมด:</span>
                    <span className="text-white font-semibold">{modeData.commands.length}</span>
                  </div>
                  {modeData.isRunning && modeData.currentCommandIndex >= 0 && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-400">คำสั่งปัจจุบัน:</span>
                        <span className="text-yellow-400 font-semibold">
                          {modeData.currentCommandIndex + 1} / {modeData.commands.length}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-slate-700">
                        <div className="text-xs text-slate-500 mb-1">กำลังดำเนินการ:</div>
                        <div className="text-sm text-white">
                          {modeData.commands[modeData.currentCommandIndex].description}
                        </div>
                        <div className="text-xs text-green-400 mt-1 font-mono">
                          [{modeData.commands[modeData.currentCommandIndex].sequence.map(p => p + 1).join(' → ')}]
                        </div>
                      </div>
                    </>
                  )}
                  {!modeData.isRunning && modeData.commands.length > 0 && (
                    <div className="text-center text-slate-500 text-xs pt-2 border-t border-slate-700">
                      คลิก &quot;ทดลองเล่นตัวอย่าง&quot; เพื่อเริ่มการดำเนินการ
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Command Preview */}
            {modeData.commands.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-purple-400">
                  ลำดับคำสั่ง
                </h3>
                {modeData.commands.map((command, index) => (
                  <div
                    key={command.id}
                    className={`p-3 rounded-lg border-l-4 transition-all ${
                      modeData.currentCommandIndex === index
                        ? 'bg-purple-900/50 border-purple-400 shadow-lg'
                        : modeData.currentCommandIndex > index
                        ? 'bg-slate-900 border-green-500 opacity-60'
                        : 'bg-slate-900 border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-purple-300">
                        คำสั่ง {command.id}
                      </span>
                      {modeData.currentCommandIndex === index && (
                        <span className="text-xs bg-purple-500 text-white px-2 py-1 rounded-full font-bold animate-bounce">
                          ► กำลังดำเนินการ
                        </span>
                      )}
                      {modeData.currentCommandIndex > index && (
                        <span className="text-xs bg-green-500 text-white px-2 py-1 rounded-full font-bold">
                          ✓ เสร็จสิ้น
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mb-1">
                      {command.description}
                    </div>
                    <div className="flex gap-1 mt-2">
                      {command.sequence.map((padIndex, i) => (
                        <div
                          key={i}
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                            modeData.currentCommandIndex === index && modeData.activePadIndex === padIndex
                              ? 'bg-yellow-500 border-yellow-300 text-black'
                              : 'bg-slate-700 border-slate-600 text-slate-300'
                          }`}
                        >
                          {padIndex + 1}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {modeData.commands.length === 0 && (
              <div className="flex items-center justify-center h-64 text-slate-500">
                เพิ่มรูปแบบการฝึกเพื่อแสดงภาพการทำงานของแพด
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
