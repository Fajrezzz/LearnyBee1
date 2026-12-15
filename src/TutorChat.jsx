import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Send, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { clearTutorMessages, loadTutorMessages, saveTutorMessages, tutorWelcomeMessage } from './lib/tutorHistory.js';
import { isTutorApiConfigured, MAX_TUTOR_MESSAGE_LENGTH, requestTutorReply } from './lib/tutor.js';
import { getTutorViewCopy } from './lib/learningViewCopy.js';

function TutorHeading({ eyebrow, title, subtitle }) {
  return <div className="page-heading-row"><div className="page-heading-copy"><div className="section-kicker"><span className="eyebrow-dot" />{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div></div>;
}

function messageError(error, copy, locale) {
  if (error?.code === 'timeout') return copy.timeout;
  if (error?.code === 'invalid-json' || error?.code === 'invalid-response' || error?.code === 'empty-response') return copy.unreadable;
  if (error?.code === 'http') return copy.unavailable;
  if (error?.code === 'message-too-long') return copy.messageTooLong.replace('{max}', MAX_TUTOR_MESSAGE_LENGTH.toLocaleString(locale));
  return copy.network;
}

function newMessageId() {
  return `tutor-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

export function TutorChatView({ user, locale = 'id', tFn }) {
  const ownerId = user?.id || 'guest';
  const copy = getTutorViewCopy(locale);
  const [messages, setMessages] = useState(() => loadTutorMessages(ownerId, locale));
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failedRequest, setFailedRequest] = useState(null);
  const endRef = useRef(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(false);
  const abortRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);
  useEffect(() => {
    const welcome = tutorWelcomeMessage(locale);
    setMessages((current) => current[0]?.id === welcome.id && current[0]?.source === 'system' && current[0]?.text !== welcome.text
      ? [welcome, ...current.slice(1)]
      : current);
  }, [locale]);
  useEffect(() => { saveTutorMessages(ownerId, messages); }, [messages, ownerId]);
  useEffect(() => {
    try { endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }); }
    catch (scrollError) { console.warn('[Tutor Bee] Auto-scroll unavailable:', scrollError); }
  }, [messages, busy, error]);

  const submitQuestion = async (rawText, retryMessageId = '') => {
    if (busyRef.current) return;
    const question = String(rawText ?? '').trim();
    if (!question) return;
    if (question.length > MAX_TUTOR_MESSAGE_LENGTH) {
      setError(copy.messageTooLong.replace('{max}', MAX_TUTOR_MESSAGE_LENGTH.toLocaleString(locale)));
      return;
    }
    const existingMessage = retryMessageId ? messages.find((message) => message.id === retryMessageId) : null;
    const userMessage = existingMessage || { id: newMessageId(), role: 'you', text: question, source: 'user' };
    const conversation = existingMessage ? messages : [...messages, userMessage];
    const priorHistory = conversation.filter((message) => message.id !== userMessage.id).slice(-12);
    if (!existingMessage) setMessages((current) => [...current, userMessage].slice(-60));
    busyRef.current = true;
    setBusy(true);
    setError('');
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await requestTutorReply({
        message: question,
        history: priorHistory,
        locale,
        signal: controller.signal,
      });
      if (!result || typeof result.answer !== 'string' || !result.answer.trim()) throw Object.assign(new Error('Empty Tutor Bee answer.'), { code: 'empty-response' });
      if (!mountedRef.current) return;
      setMessages((current) => [...current, { id: newMessageId(), role: 'bee', text: result.answer.trim(), source: result.source === 'ai' ? 'ai' : 'demo' }].slice(-60));
      setFailedRequest(null);
      setInput((current) => current.trim() === question ? '' : current);
    } catch (requestError) {
      if (!mountedRef.current || requestError?.code === 'aborted') return;
      console.error('[Tutor Bee] Request failed:', requestError?.code || 'unknown', requestError);
      setError(messageError(requestError, copy, locale));
      setFailedRequest({ messageId: userMessage.id, text: question });
    } finally {
      busyRef.current = false;
      if (abortRef.current === controller) abortRef.current = null;
      if (mountedRef.current) setBusy(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    void submitQuestion(input);
  };
  const retry = () => {
    if (failedRequest) void submitQuestion(failedRequest.text, failedRequest.messageId);
  };
  const clearChat = () => {
    if (busyRef.current) return;
    clearTutorMessages(ownerId);
    setMessages([tutorWelcomeMessage(locale)]);
    setInput(''); setError(''); setFailedRequest(null);
  };
  const onInputKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
      event.preventDefault();
      void submitQuestion(input);
    }
  };
  const apiConfigured = isTutorApiConfigured();
  const displayName = String(user?.name || '').trim().split(/\s+/u)[0];

  return <div className="page-shell tutor-page">
    <TutorHeading eyebrow={copy.kicker} title={tFn('tutor.title')} subtitle={tFn('tutor.subtitle')} />
    <div className="tutor-layout">
      <section className="tutor-chat card-surface" aria-label={copy.chatLabel}>
        <div className="chat-top">
          <div className="tutor-avatar"><img src="/assets/bee-mascot.jpg" alt="Bee" /></div>
          <div className="chat-title-stack"><strong>{displayName ? `Tutor Bee · ${displayName}` : 'Tutor Bee'}</strong><small><span className={`online-dot ${apiConfigured ? 'configured' : 'demo'}`} />{apiConfigured ? copy.statusConfigured : copy.statusDemo}</small></div>
          <button className="icon-only-button chat-clear-button" type="button" aria-label={copy.clear} title={copy.clear} disabled={busy} onClick={clearChat}><Trash2 size={16} /></button>
          <span className="chat-sparkle"><Sparkles size={18} /></span>
        </div>
        <div className="chat-messages" aria-live="polite" aria-relevant="additions text">
          {messages.map((message) => <div className={`chat-line ${message.role}`} key={message.id}>
            <div className="chat-message-wrap"><span className="chat-bubble">{message.text}</span>{message.role === 'bee' && (message.source === 'ai' || message.source === 'demo') && <small className="chat-source-badge">{message.source === 'ai' ? copy.aiReply : copy.localReply}</small>}</div>
          </div>)}
          {busy && <div className="chat-line bee" role="status" aria-label={copy.loadingStatus}><span className="typing-dots"><i /><i /><i /></span><small>{copy.loading}</small></div>}
          <div ref={endRef} />
        </div>
        {error && <div className="tutor-error-message" role="alert"><p>{error}</p><button type="button" className="button button-ghost button-small" disabled={busy} onClick={retry}><RotateCcw size={14} />{copy.retry}</button></div>}
        <form className="chat-input-row tutor-input-row" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="tutor-message-input">{copy.yourQuestion}</label>
          <textarea id="tutor-message-input" rows="2" value={input} maxLength={MAX_TUTOR_MESSAGE_LENGTH} onChange={(event) => setInput(event.target.value)} onKeyDown={onInputKeyDown} placeholder={tFn('tutor.placeholder')} aria-describedby="tutor-message-count" />
          <button type="submit" className="button button-primary" aria-label={tFn('tutor.send')} title={tFn('tutor.send')} disabled={busy || !input.trim()}><Send size={17} /></button>
        </form>
        <div className="chat-input-meta"><small id="tutor-message-count">{input.length.toLocaleString(locale)} / {MAX_TUTOR_MESSAGE_LENGTH.toLocaleString(locale)}</small><small>{copy.enter} · {copy.shiftEnter}</small></div>
        <div className="chat-disclaimer"><ShieldCheck size={14} />{copy.privacy}</div>
      </section>
      <aside className="tutor-side">
        <div className="tutor-side-card">
          <span className="mini-eyebrow">{copy.sideKicker}</span>
          <h3>{copy.sideTitle}</h3>
          <ol><li>{copy.tipOne}</li><li>{copy.tipTwo}</li><li>{copy.tipThree}</li></ol>
          <span className="sample-badge"><CheckCircle2 size={12} />{apiConfigured ? copy.connected : copy.transparentDemo}</span>
        </div>
      </aside>
    </div>
  </div>;
}
