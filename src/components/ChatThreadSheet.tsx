import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { subscribeConversationMessages } from '../services/firestoreService';
import type { ChatMessage } from '../types';
import {
  SCHEMA_LIMITS,
  formatShortMessageTime,
  getInitials,
  validateMessageText,
} from '../utils/matching';
import { SafeImage } from './SafeImage';

interface ChatThreadSheetProps {
  open: boolean;
  onClose: () => void;
  conversationId: string;
  hasExistingConversation: boolean;
  currentUserId: string;
  currentUserRole: 'customer' | 'worker';
  peerName: string;
  peerSubtitle: string;
  peerPhotoUrl: string;
  onSendMessage: (text: string) => Promise<void>;
}

const CUSTOMER_QUICK_PROMPTS = [
  'Hi, are you available for a job soon?',
  'Can you share an estimate for my area?',
  'What time works best for you?',
];

export function ChatThreadSheet({
  open,
  onClose,
  conversationId,
  hasExistingConversation,
  currentUserId,
  currentUserRole,
  peerName,
  peerSubtitle,
  peerPhotoUrl,
  onSendMessage,
}: ChatThreadSheetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shouldSubscribe, setShouldSubscribe] = useState(hasExistingConversation);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShouldSubscribe(hasExistingConversation);
  }, [hasExistingConversation, conversationId]);

  useEffect(() => {
    if (!open) {
      setDraft('');
      setError(null);
      return;
    }
    if (!shouldSubscribe) {
      setMessages([]);
      return;
    }
    const unsub = subscribeConversationMessages(
      conversationId,
      (list) => setMessages(list),
      () => {
        setError('Could not load messages right now. Please try again.');
      },
    );
    return unsub;
  }, [open, conversationId, shouldSubscribe]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open]);

  if (!open) return null;

  const handleSend = async (rawText?: string) => {
    if (sending) return;
    const textToSend = (rawText ?? draft).trim();
    const validationErr = validateMessageText(textToSend);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await onSendMessage(textToSend);
      setShouldSubscribe(true);
      setDraft('');
    } catch {
      setError('Could not send message. Please check your connection and try again.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSend();
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat with ${peerName}`}
    >
      <div className="w-full h-[90%] bg-[#111114] border-t border-white/[0.1] rounded-t-[28px] flex flex-col overflow-hidden animate-sheet-up">
        {/* Chat Header */}
        <div className="shrink-0 px-5 pt-4 pb-3 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SafeImage
              src={peerPhotoUrl}
              alt={peerName}
              initials={getInitials(peerName)}
              className="h-10 w-10 rounded-xl object-cover shrink-0 border border-white/[0.1]"
            />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-white truncate">{peerName}</h2>
              <p className="text-[11px] text-zinc-400 truncate font-mono">{peerSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="btn-luxury h-10 w-10 rounded-xl bg-[#1A1A1F] hover:bg-[#24242B] flex items-center justify-center text-zinc-300 shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto mobile-scroll px-4 py-4 space-y-3">
          {messages.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-4">
              <div className="h-12 w-12 mx-auto rounded-2xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center text-[#E5B869]">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">Start a conversation</p>
                <p className="text-xs text-zinc-400 leading-relaxed max-w-[260px] mx-auto">
                  Send a direct message to {peerName.split(' ')[0]} to discuss job details,
                  availability, or pricing.
                </p>
              </div>
              {currentUserRole === 'customer' && (
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {CUSTOMER_QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={sending}
                      onClick={() => void handleSend(prompt)}
                      className="btn-luxury px-3 py-2 rounded-xl bg-[#17171C] hover:bg-[#1F1F26] border border-white/[0.08] text-[11px] font-medium text-zinc-200 text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === currentUserId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed break-words ${
                      isMine
                        ? 'bg-[#E5B869] text-[#09090B] font-medium rounded-br-md'
                        : 'bg-[#19191F] text-zinc-100 border border-white/[0.08] rounded-bl-md'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-zinc-500 mt-1 px-1 tabular-nums">
                    {formatShortMessageTime(msg.createdAt)}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Error banner */}
        {error && (
          <p role="alert" className="px-5 pb-2 text-xs font-medium text-rose-400">
            {error}
          </p>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="shrink-0 p-3.5 border-t border-white/[0.08] bg-[#0D0D10] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={draft}
            maxLength={SCHEMA_LIMITS.MESSAGE_MAX}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            placeholder={`Message ${peerName.split(' ')[0]}...`}
            aria-label={`Write a message to ${peerName}`}
            className="flex-1 h-[46px] px-4 rounded-2xl bg-[#17171C] border border-white/[0.08] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E5B869]"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="btn-luxury h-[46px] w-[46px] rounded-2xl bg-[#E5B869] hover:bg-[#ECC67F] text-[#09090B] flex items-center justify-center shrink-0 disabled:opacity-45"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
