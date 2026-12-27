/**
 * Reusable MCP-Powered Health Assistant Chatbot
 * Works in both Patient Dashboard (symptom intake → clarifying questions → queued to doctor)
 * and Doctor Dashboard (triage queue, silent failure watch, care windows, hospital simulation).
 */

import React, { useState, useRef, useEffect } from 'react';
import { sendChatMessage } from '../services/clinicalService';
import './HealthChatbot.css';

const renderFormattedText = (text) => {
  return String(text || '')
    .split('\n')
    .map((line, lineIdx) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <span key={lineIdx} className="chat-line">
          {parts.map((part, i) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={i}>{part.slice(2, -2)}</strong>
            ) : (
              part.replace(/\*/g, '')
            )
          )}
        </span>
      );
    });
};

const getInitialGreeting = (role, userName) => {
  const first = (userName || (role === 'doctor' ? 'Doctor' : 'there')).split(' ')[0];
  if (role === 'doctor') {
    return {
      sender: 'bot',
      text: `Hello ${first} — I'm your **2Care Clinical Assistant**. Ask me to inspect the triage queue, check silent failure alerts, summarize care windows, or simulate ICU capacity.`,
      quickReplies: [
        'Show triage queue',
        'Check silent failures',
        'Care recommendations',
        'Simulate 40% inflow'
      ],
      toolsUsed: []
    };
  }

  return {
    sender: 'bot',
    text: `Hi ${first} — tell me what issue or symptoms you're experiencing today. I'll ask a few quick follow-up questions, analyze it, and share a summary with your care team.`,
    quickReplies: [
      'Persistent Fever',
      'Shortness of Breath',
      'Chest Tightness',
      'Cough & Fatigue'
    ],
    toolsUsed: []
  };
};

const HealthChatbot = ({ role = 'patient', user, onDashboardUpdate }) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => [getInitialGreeting(role, user?.full_name)]);
  const [chatState, setChatState] = useState({});
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (open && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const handleReset = () => {
    setMessages([getInitialGreeting(role, user?.full_name)]);
    setChatState({});
    setInput('');
  };

  const submitMessage = async (text, forceAnalyze = false) => {
    const trimmed = String(text || '').trim();
    if (!trimmed || sending) return;

    setMessages((prev) => [...prev, { sender: 'user', text: trimmed }]);
    setInput('');
    setSending(true);

    const res = await sendChatMessage({
      role,
      message: trimmed,
      state: chatState,
      userId: user?.id,
      userName: user?.full_name,
      forceAnalyze
    });

    setChatState(res.state || {});
    setMessages((prev) => [
      ...prev,
      {
        sender: 'bot',
        text: res.reply,
        quickReplies: res.quickReplies || [],
        toolsUsed: res.toolsUsed || [],
        analysis: res.analysis || null
      }
    ]);
    setSending(false);

    if (res.dashboardUpdated && onDashboardUpdate) {
      onDashboardUpdate();
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitMessage(input);
  };

  const lastMessage = messages[messages.length - 1];
  const quickReplies = !sending && lastMessage?.sender === 'bot' ? lastMessage.quickReplies || [] : [];

  return (
    <div className="hchat-root">
      {open && (
        <div className="hchat-panel" role="dialog" aria-label="Health Assistant Chat">
          <div className="hchat-header">
            <div className="hchat-head-info">
              <span className="hchat-avatar" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              <div>
                <strong>{role === 'doctor' ? 'Clinical Assistant' : 'Care Assistant'}</strong>
                <span>{role === 'doctor' ? 'Clinical MCP Workspace' : 'Guided symptom check'}</span>
              </div>
            </div>

            <div className="hchat-head-actions">
              <button
                type="button"
                className="hchat-icon-btn"
                onClick={handleReset}
                title="Start new chat"
                aria-label="Start new chat"
              >
                ↻
              </button>
              <button
                type="button"
                className="hchat-icon-btn"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close chat"
              >
                ×
              </button>
            </div>
          </div>

          <div className="hchat-body">
            {messages.map((msg, idx) => (
              <div key={idx} className={`hchat-msg ${msg.sender}`}>
                <div className="hchat-bubble">{renderFormattedText(msg.text)}</div>

                {msg.analysis && (
                  <div className="hchat-analysis-card">
                    <div className="hac-top">
                      <strong>{msg.analysis.topCondition}</strong>
                      <span className={`sev-pill sev-${msg.analysis.riskLevel.toLowerCase()}`}>
                        {msg.analysis.riskLevel}
                      </span>
                    </div>
                    <div className="hac-meta">
                      Confidence: <strong>{msg.analysis.confidence}%</strong> • {msg.analysis.windowText}
                    </div>
                    <div className="hac-action">{msg.analysis.action}</div>
                    {msg.analysis.dashboardNotified && (
                      <div className="hac-sent">✓ Sent to doctor triage queue ({msg.analysis.queuedId})</div>
                    )}
                  </div>
                )}

                {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                  <div className="hchat-tools">
                    MCP tools: {msg.toolsUsed.join(' → ')}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="hchat-msg bot">
                <div className="hchat-bubble hchat-typing">Analyzing with assistant...</div>
              </div>
            )}

            {quickReplies.length > 0 && (
              <div className="hchat-quick-row">
                {quickReplies.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    className="hchat-quick-chip"
                    onClick={() => submitMessage(qr, qr.toLowerCase() === 'analyze now')}
                  >
                    {qr}
                  </button>
                ))}
              </div>
            )}

            <div ref={endRef} />
          </div>

          <form className="hchat-input-bar" onSubmit={handleFormSubmit}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                role === 'doctor'
                  ? 'Ask about triage, silent watch, or ICU...'
                  : 'Describe your symptoms...'
              }
              disabled={sending}
            />
            <button type="submit" className="hchat-send-btn" disabled={sending || !input.trim()}>
              Send
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="hchat-launcher"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open health assistant chat"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>{open ? 'Close Chat' : role === 'doctor' ? 'Clinical Chat' : 'Care Assistant'}</span>
      </button>
    </div>
  );
};

export default HealthChatbot;
