import { useState, useRef, useEffect } from 'react';
import { sendMessage, sendVoiceMessage } from '../services/ai.service';
import ChatMessage from '../components/ai/ChatMessage';
import ChatInput from '../components/ai/ChatInput';
import QuickActions from '../components/ai/QuickActions';
import { MessageCircle, Bot, Stars, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';
import { useTranslation } from '../hooks/useTranslation';

export default function AIChat() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const prevLengthRef = useRef(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('chatHistory');
      if (saved) {
        const parsed = JSON.parse(saved);
        setMessages(parsed);
        prevLengthRef.current = parsed.length;
      }
    } catch {
      // ignore corrupted history
    }
  }, []);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    localStorage.setItem('chatHistory', JSON.stringify(messages));
    if (messages.length > prevLengthRef.current) {
      scrollToBottom();
    }
    prevLengthRef.current = messages.length;
  }, [messages]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const stripThinkTags = (text) => {
    if (typeof text !== 'string') return text;
    return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  };

  const handleSend = async (text) => {
    if (!text.trim()) return;
    const userMessage = { role: 'user', content: text, timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const response = await sendMessage(text);
      let reply = response.reply || response.message || response;
      if (typeof reply === 'string') {
        reply = stripThinkTags(reply);
      }
      const aiMessage = {
        role: 'assistant',
        content: typeof reply === 'string' ? reply : JSON.stringify(reply),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('AI Chat error:', error);
      const errorMsg = {
        role: 'assistant',
        content: t('ai_chat.error_message'),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceSend = async (base64Audio, contentType) => {
    setLoading(true);
    const tempUserMsg = {
      role: 'user',
      content: `🎙️ ${t('ai_chat.processing_voice')}`,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const response = await sendVoiceMessage(base64Audio, contentType);
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = {
          role: 'user',
          content: response.transcript || `🎙️ ${t('ai_chat.voice_processed')}`,
          timestamp: new Date(),
        };
        return next;
      });

      let reply = response.reply || t('ai_chat.voice_processed');
      if (typeof reply === 'string') {
        reply = stripThinkTags(reply);
      }
      const aiMessage = {
        role: 'assistant',
        content: typeof reply === 'string' ? reply : JSON.stringify(reply),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);

      if (response.audioBase64) {
        const audio = new Audio(`data:audio/wav;base64,${response.audioBase64}`);
        audio.play().catch((e) => console.error('Audio play error', e));
      }
    } catch (error) {
      console.error('AI Voice Chat error:', error);
      const errorMsg = {
        role: 'assistant',
        content: t('ai_chat.error_message'),
        timestamp: new Date(),
      };
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = {
          role: 'user',
          content: `🎙️ ${t('ai_chat.voice_failed')}`,
          timestamp: new Date(),
        };
        return [...next, errorMsg];
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    localStorage.removeItem('chatHistory');
  };

  return (
    <div className="py-6 sm:py-8 animate-fade-in">
      <div className="container mx-auto px-4 max-w-5xl flex flex-col h-[calc(100vh-150px)] min-h-[520px]">
        <header className="mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-4 animate-fade-in-up">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl theme-button shadow-agri text-white">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold theme-heading leading-tight">
                {t('ai_chat.title')}
              </h1>
              <p className="theme-subtle text-xs sm:text-sm font-medium">
                {t('ai_chat.subtitle')}
              </p>
            </div>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearChat}
              className="theme-button-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
            >
              <Trash2 size={14} />
              <span>{t('ai_chat.clear_chat')}</span>
            </button>
          )}
        </header>

        <div className="flex-1 flex flex-col w-full rounded-3xl theme-surface-strong overflow-hidden">
          <div
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto p-4 sm:p-7 space-y-5 scroll-smooth theme-surface-soft border-0"
          >
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-full py-8 sm:py-12 text-center animate-fade-in">
                <div className="p-5 sm:p-6 rounded-3xl theme-panel mb-5 relative">
                  <div className="absolute -top-2.5 -right-2.5 p-2 theme-button rounded-xl text-white shadow-agri">
                    <Stars className="w-4 h-4" />
                  </div>
                  <MessageCircle className="w-12 h-12 sm:w-14 sm:h-14 theme-brand-text mx-auto" strokeWidth={1.6} />
                </div>
                <h2 className="font-heading text-lg sm:text-xl font-bold theme-heading mb-2 max-w-md mx-auto">
                  {t('ai_chat.welcome_message')}
                </h2>
                <p className="theme-subtle font-semibold text-xs uppercase tracking-wider mb-6">
                  {t('ai_chat.quick_prompt_hint')}
                </p>
                <div className="w-full max-w-3xl">
                  <QuickActions onSelect={handleSend} />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, idx) => (
                  <div key={idx} className="animate-fade-in-up">
                    <ChatMessage message={msg} />
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start animate-fade-in pl-12">
                    <div className="theme-panel flex items-center gap-1.5 px-4 py-3 rounded-2xl">
                      <span className="w-2 h-2 rounded-full bg-primary-500 animate-bounce" />
                      <span className="w-2 h-2 rounded-full bg-primary-500 animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-2 h-2 rounded-full bg-primary-500 animate-bounce [animation-delay:-0.3s]" />
                      <span className="ml-2 text-xs theme-subtle font-medium">
                        {t('ai_chat.typing')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 sm:p-5 theme-surface-strong border-t theme-border border-x-0 border-b-0">
            <div className="max-w-4xl mx-auto">
              <ChatInput onSend={handleSend} onVoiceSend={handleVoiceSend} disabled={loading} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
