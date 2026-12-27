/**
 * Interactive Medical Image Issue Marker (Click for Pin, Drag for Bounding Box)
 * Uses percentage coordinates (0-100%) so markers stay aligned across any screen size.
 */

import React, { useState, useRef } from 'react';
import './ImageAnnotator.css';

const SEVERITIES = ['Critical', 'High', 'Moderate', 'Note'];

const ImageAnnotator = ({
  src,
  alt,
  annotations = [],
  onAdd,
  onDelete,
  activeId,
  onSelect
}) => {
  const [markMode, setMarkMode] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const [draft, setDraft] = useState(null); // { x_pct, y_pct, w_pct, h_pct }
  const [label, setLabel] = useState('');
  const [severity, setSeverity] = useState('High');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const stageRef = useRef(null);

  const getPctPoint = (e) => {
    const rect = stageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    return {
      x: Math.max(0, Math.min(100, Number(x.toFixed(2)))),
      y: Math.max(0, Math.min(100, Number(y.toFixed(2))))
    };
  };

  const handlePointerDown = (e) => {
    if (!markMode || saving) return;
    if (e.button !== 0) return;
    e.preventDefault();
    const pt = getPctPoint(e);
    setDragStart(pt);
    setDraft({ x_pct: pt.x, y_pct: pt.y, w_pct: 0, h_pct: 0 });
    setError('');
  };

  const handlePointerMove = (e) => {
    if (!markMode || !dragStart) return;
    const pt = getPctPoint(e);
    setDraft({
      x_pct: Math.min(dragStart.x, pt.x),
      y_pct: Math.min(dragStart.y, pt.y),
      w_pct: Number(Math.abs(pt.x - dragStart.x).toFixed(2)),
      h_pct: Number(Math.abs(pt.y - dragStart.y).toFixed(2))
    });
  };

  const handlePointerUp = () => {
    if (!markMode || !dragStart) return;
    setDragStart(null);
    // Tiny drags collapse to a crisp circular pin marker
    if (draft && (draft.w_pct < 2 || draft.h_pct < 2)) {
      setDraft({ x_pct: draft.x_pct, y_pct: draft.y_pct, w_pct: 0, h_pct: 0 });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!draft) return;
    if (!label.trim()) {
      setError('Please enter a short label for the marked issue.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onAdd({
        label: label.trim(),
        severity,
        note: note.trim(),
        ...draft
      });
      setDraft(null);
      setLabel('');
      setNote('');
      setSeverity('High');
      setMarkMode(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save marker.');
    } finally {
      setSaving(false);
    }
  };

  const cancelDraft = () => {
    setDraft(null);
    setDragStart(null);
    setLabel('');
    setNote('');
    setError('');
  };

  return (
    <div className="annotator-wrap">
      <div className="annotator-toolbar">
        <div className="annotator-mode-btns">
          <button
            type="button"
            className={`btn btn-small ${markMode ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setMarkMode((v) => !v);
              if (markMode) cancelDraft();
            }}
          >
            {markMode ? 'Marking Active (Click or Drag)' : '+ Mark Issue on Image'}
          </button>
          {draft && (
            <button type="button" className="btn btn-small btn-secondary" onClick={cancelDraft}>
              Clear Selection
            </button>
          )}
        </div>
        <span className="badge">{annotations.length} marked</span>
      </div>

      {markMode && !draft && (
        <div className="annotator-hint">
          Click anywhere on the image to place a numbered pin, or click &amp; drag to highlight a region.
        </div>
      )}

      <div
        ref={stageRef}
        className={`annotator-stage ${markMode ? 'is-marking' : ''}`}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
      >
        <img src={src} alt={alt} className="annotator-image" draggable={false} />

        {/* Existing Saved Markers */}
        {annotations.map((item, idx) => {
          const isBox = item.w_pct > 0 && item.h_pct > 0;
          const isSelected = activeId === item.id;
          const sevClass = `mk-${(item.severity || 'High').toLowerCase()}`;

          return isBox ? (
            <div
              key={item.id}
              className={`marker-box ${sevClass} ${isSelected ? 'is-selected' : ''}`}
              style={{
                left: `${item.x_pct}%`,
                top: `${item.y_pct}%`,
                width: `${item.w_pct}%`,
                height: `${item.h_pct}%`
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.(item.id);
              }}
              title={`${item.label} (${item.severity})`}
            >
              <span className="marker-badge-num">{idx + 1}</span>
              <span className="marker-float-label">{item.label}</span>
            </div>
          ) : (
            <button
              key={item.id}
              type="button"
              className={`marker-pin ${sevClass} ${isSelected ? 'is-selected' : ''}`}
              style={{ left: `${item.x_pct}%`, top: `${item.y_pct}%` }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.(item.id);
              }}
              title={`${item.label} (${item.severity})`}
            >
              {idx + 1}
              <span className="marker-pin-tip">{item.label}</span>
            </button>
          );
        })}

        {/* Active Draft Box / Pin */}
        {draft &&
          (draft.w_pct > 0 && draft.h_pct > 0 ? (
            <div
              className="marker-box is-draft"
              style={{
                left: `${draft.x_pct}%`,
                top: `${draft.y_pct}%`,
                width: `${draft.w_pct}%`,
                height: `${draft.h_pct}%`
              }}
            >
              <span className="marker-badge-num">NEW</span>
            </div>
          ) : (
            <div
              className="marker-pin is-draft"
              style={{ left: `${draft.x_pct}%`, top: `${draft.y_pct}%` }}
            >
              +
            </div>
          ))}
      </div>

      {/* Inline Marker Form after clicking/dragging */}
      {draft && !dragStart && (
        <form className="annotator-form" onSubmit={handleSave}>
          <div className="annotator-form-row">
            <div className="form-group">
              <label htmlFor="ann-label">Issue Label *</label>
              <input
                id="ann-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g., Highlighted shadow, Fracture line, Check spot"
                maxLength={80}
                autoFocus
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="ann-sev">Severity</label>
              <select
                id="ann-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="ann-note">Notes (Optional)</label>
            <input
              id="ann-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add observations for doctor review..."
              maxLength={300}
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="annotator-form-actions">
            <button type="submit" className="btn btn-primary btn-small" disabled={saving}>
              {saving ? 'Saving...' : 'Save Marker'}
            </button>
            <button type="button" className="btn btn-secondary btn-small" onClick={cancelDraft}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ImageAnnotator;
