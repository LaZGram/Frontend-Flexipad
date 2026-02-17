'use client';

import { useState, useEffect } from 'react';

export default function TemplateList() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:3000/pattern-mode/templates');
      if (!response.ok) throw new Error('Failed to fetch templates');
      const data = await response.json();
      setTemplates(data);
    } catch (error) {
      console.error('Error fetching templates:', error);
      alert('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (templateId) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      const response = await fetch(`http://localhost:3000/pattern-mode/templates/${templateId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete template');
      
      alert('Template deleted successfully');
      fetchTemplates();
      if (selectedTemplate?.id === templateId) {
        setSelectedTemplate(null);
        setShowDetails(false);
      }
    } catch (error) {
      console.error('Error deleting template:', error);
      alert('Failed to delete template');
    }
  };

  const handleViewDetails = (template) => {
    setSelectedTemplate(template);
    setShowDetails(true);
    setIsEditing(false);
  };

  const handleEdit = (template) => {
    setEditingTemplate(template);
    setEditFormData({
      ...template.config,
      metadata: {
        ...template.config.metadata,
        name: template.name
      }
    });
    setIsEditing(true);
    setSelectedTemplate(template);
  };

  const handleSaveEdit = async () => {
    if (!editingTemplate || !editFormData) return;

    try {
      const response = await fetch(`http://localhost:3000/pattern-mode/templates/${editingTemplate.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editFormData),
      });

      if (!response.ok) throw new Error('Failed to update template');
      
      alert('Template updated successfully!');
      setIsEditing(false);
      setEditingTemplate(null);
      setEditFormData(null);
      fetchTemplates();
    } catch (error) {
      console.error('Error updating template:', error);
      alert('Failed to update template. Please try again.');
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingTemplate(null);
    setEditFormData(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading templates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-230px)]">
      {/* Templates List */}
      <div className="lg:col-span-2 bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex flex-col">
        <div className="bg-slate-900 px-4 py-3 border-b border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Pattern Templates</h2>
              <p className="text-sm text-slate-400">{templates.length} templates available</p>
            </div>
            <button
              onClick={fetchTemplates}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium transition-colors"
            >
              🔄 Refresh
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {templates.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-slate-500">
              <div className="text-center">
                <p className="text-lg mb-2">No templates found</p>
                <p className="text-sm">Create your first template in Pattern Mode</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((template) => (
                <div
                  key={template.id}
                  className={`bg-slate-900 rounded-lg border-2 transition-all hover:scale-105 cursor-pointer ${
                    selectedTemplate?.id === template.id
                      ? 'border-blue-500 shadow-lg'
                      : 'border-slate-700 hover:border-slate-600'
                  }`}
                  onClick={() => handleViewDetails(template)}
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-white">{template.name}</h3>
                      </div>
                    </div>

                    <p className="text-sm text-slate-400 mb-3 line-clamp-2">{template.description}</p>

                    <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                      <span>📊 {template.levels} levels</span>
                      <span>👤 {template.config.metadata.author}</span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetails(template);
                        }}
                        className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded text-xs font-medium transition-colors"
                      >
                        View
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(template);
                        }}
                        className="flex-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded text-xs font-medium transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(template.id);
                        }}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 rounded text-xs font-medium transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Details Panel */}
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex flex-col">
        <div className="bg-slate-900 px-4 py-3 border-b border-slate-700 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold">{isEditing ? 'Edit Template' : 'Template Details'}</h2>
            <p className="text-sm text-slate-400">{isEditing ? 'Modify configuration' : 'View configuration'}</p>
          </div>
          {isEditing && (
            <div className="flex gap-2">
              <button
                onClick={handleSaveEdit}
                className="px-3 py-2 bg-green-600 hover:bg-green-700 rounded text-sm font-medium transition-colors"
              >
                💾 Save
              </button>
              <button
                onClick={handleCancelEdit}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto p-4">
          {!selectedTemplate ? (
            <div className="flex items-center justify-center h-64 text-slate-500">
              Select a template to view details
            </div>
          ) : isEditing && editFormData ? (
            <div className="space-y-4">
              {/* Edit Form */}
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <h4 className="text-sm font-semibold text-blue-400 mb-3">Metadata</h4>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Template Name</label>
                    <input
                      type="text"
                      value={editFormData.metadata.name || ''}
                      onChange={(e) => setEditFormData({
                        ...editFormData,
                        metadata: { ...editFormData.metadata, name: e.target.value }
                      })}
                      className="w-full px-2 py-1.5 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Description</label>
                    <input
                      type="text"
                      value={editFormData.metadata.description || ''}
                      onChange={(e) => setEditFormData({
                        ...editFormData,
                        metadata: { ...editFormData.metadata, description: e.target.value }
                      })}
                      className="w-full px-2 py-1.5 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Author</label>
                    <input
                      type="text"
                      value={editFormData.metadata.author || ''}
                      onChange={(e) => setEditFormData({
                        ...editFormData,
                        metadata: { ...editFormData.metadata, author: e.target.value }
                      })}
                      className="w-full px-2 py-1.5 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Pattern Settings */}
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <h4 className="text-sm font-semibold text-blue-400 mb-3">Pattern Settings</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Step Timing (ms)</label>
                    <input
                      type="number"
                      value={editFormData.patternSettings.stepTimingMs}
                      onChange={(e) => setEditFormData({
                        ...editFormData,
                        patternSettings: { ...editFormData.patternSettings, stepTimingMs: parseInt(e.target.value) || 0 }
                      })}
                      className="w-full px-2 py-1.5 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Show Duration (ms)</label>
                    <input
                      type="number"
                      value={editFormData.patternSettings.showPatternDurationMs}
                      onChange={(e) => setEditFormData({
                        ...editFormData,
                        patternSettings: { ...editFormData.patternSettings, showPatternDurationMs: parseInt(e.target.value) || 0 }
                      })}
                      className="w-full px-2 py-1.5 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Input Timeout (ms)</label>
                    <input
                      type="number"
                      value={editFormData.patternSettings.inputTimeoutMs}
                      onChange={(e) => setEditFormData({
                        ...editFormData,
                        patternSettings: { ...editFormData.patternSettings, inputTimeoutMs: parseInt(e.target.value) || 0 }
                      })}
                      className="w-full px-2 py-1.5 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Max Sequence</label>
                    <input
                      type="number"
                      value={editFormData.patternSettings.maxSequenceLength}
                      onChange={(e) => setEditFormData({
                        ...editFormData,
                        patternSettings: { ...editFormData.patternSettings, maxSequenceLength: parseInt(e.target.value) || 0 }
                      })}
                      className="w-full px-2 py-1.5 bg-slate-800 border border-slate-600 rounded text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Level Patterns - Editable */}
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-blue-400">
                    Level Patterns ({editFormData.levelPatterns.length})
                  </h4>
                  <button
                    onClick={() => {
                      const newLevel = {
                        level: editFormData.levelPatterns.length + 1,
                        pattern: [0],
                        description: `Level ${editFormData.levelPatterns.length + 1}`
                      };
                      setEditFormData({
                        ...editFormData,
                        levelPatterns: [...editFormData.levelPatterns, newLevel]
                      });
                    }}
                    className="px-2 py-1 bg-green-600 hover:bg-green-700 rounded text-xs font-medium transition-colors"
                  >
                    + Add Level
                  </button>
                </div>
                <div className="space-y-3 max-h-96 overflow-auto">
                  {editFormData.levelPatterns.map((level, index) => (
                    <div
                      key={index}
                      className="bg-slate-800 p-3 rounded border border-slate-700"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-purple-300">
                          Level {level.level}
                        </span>
                        <button
                          onClick={() => {
                            const updatedLevels = editFormData.levelPatterns.filter((_, i) => i !== index);
                            const renumberedLevels = updatedLevels.map((lvl, i) => ({ ...lvl, level: i + 1 }));
                            setEditFormData({
                              ...editFormData,
                              levelPatterns: renumberedLevels
                            });
                          }}
                          className="px-2 py-1 bg-red-600 hover:bg-red-700 rounded text-xs font-medium transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="space-y-2">
                        <div>
                          <label className="text-xs text-slate-400 block mb-1">Description</label>
                          <input
                            type="text"
                            value={level.description}
                            onChange={(e) => {
                              const updatedLevels = [...editFormData.levelPatterns];
                              updatedLevels[index] = { ...updatedLevels[index], description: e.target.value };
                              setEditFormData({ ...editFormData, levelPatterns: updatedLevels });
                            }}
                            className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-400 block mb-1">
                            Pattern (comma-separated, 0-indexed: 0,1,2...)
                          </label>
                          <input
                            type="text"
                            defaultValue={level.pattern.join(',')}
                            onBlur={(e) => {
                              const patternArray = e.target.value
                                .split(',')
                                .map(p => parseInt(p.trim()))
                                .filter(p => !isNaN(p));
                              const updatedLevels = [...editFormData.levelPatterns];
                              updatedLevels[index] = { ...updatedLevels[index], pattern: patternArray };
                              setEditFormData({ ...editFormData, levelPatterns: updatedLevels });
                            }}
                            placeholder="e.g., 0,1,2"
                            className="w-full px-2 py-1 bg-slate-700 border border-slate-600 rounded text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div className="flex gap-1 flex-wrap pt-1">
                          {level.pattern.map((pad, i) => (
                            <div
                              key={i}
                              className="w-6 h-6 rounded-full bg-blue-600 border-2 border-blue-400 flex items-center justify-center text-[10px] font-bold text-white"
                            >
                              {pad + 1}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Header */}
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <div className="mb-3">
                  <h3 className="text-lg font-bold">{selectedTemplate.name}</h3>
                </div>
                <p className="text-sm text-slate-400">{selectedTemplate.description}</p>
              </div>

              {/* Metadata */}
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <h4 className="text-sm font-semibold text-blue-400 mb-2">Metadata</h4>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Author:</span>
                    <span className="text-white">{selectedTemplate.config.metadata.author}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Version:</span>
                    <span className="text-white">{selectedTemplate.config.metadata.version}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Created:</span>
                    <span className="text-white">{selectedTemplate.config.metadata.createdDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Template ID:</span>
                    <span className="text-white font-mono text-[10px]">{selectedTemplate.id}</span>
                  </div>
                </div>
              </div>

              {/* Pattern Settings */}
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <h4 className="text-sm font-semibold text-blue-400 mb-2">Pattern Settings</h4>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Step Timing:</span>
                    <span className="text-white">{selectedTemplate.config.patternSettings.stepTimingMs}ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Show Duration:</span>
                    <span className="text-white">{selectedTemplate.config.patternSettings.showPatternDurationMs}ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Input Timeout:</span>
                    <span className="text-white">{selectedTemplate.config.patternSettings.inputTimeoutMs}ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Max Sequence:</span>
                    <span className="text-white">{selectedTemplate.config.patternSettings.maxSequenceLength}</span>
                  </div>
                </div>
              </div>

              {/* Level Patterns */}
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <h4 className="text-sm font-semibold text-blue-400 mb-2">
                  Level Patterns ({selectedTemplate.levels})
                </h4>
                <div className="space-y-2 max-h-64 overflow-auto">
                  {selectedTemplate.config.levelPatterns.map((level, index) => (
                    <div
                      key={index}
                      className="bg-slate-800 p-2 rounded border border-slate-700"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-purple-300">
                          Level {level.level}
                        </span>
                        <span className="text-xs text-slate-500">
                          {level.pattern.length} steps
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mb-1">{level.description}</div>
                      <div className="flex gap-1 flex-wrap">
                        {level.pattern.map((pad, i) => (
                          <div
                            key={i}
                            className="w-6 h-6 rounded-full bg-slate-700 border-2 border-slate-600 flex items-center justify-center text-[10px] font-bold text-slate-300"
                          >
                            {pad + 1}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
