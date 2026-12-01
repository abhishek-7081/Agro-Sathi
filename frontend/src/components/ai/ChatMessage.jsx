import { User, Bot } from 'lucide-react';

export default function ChatMessage({ message }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in-up`}>
      <div
        className={`flex items-start gap-3 max-w-[92%] sm:max-w-[82%] lg:max-w-[72%] ${
          isUser ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div
          className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center shadow-sm ${
            isUser ? 'theme-button text-white' : 'theme-panel theme-brand-text'
          }`}
        >
          {isUser ? <User size={18} /> : <Bot size={18} />}
        </div>

        <div className={`flex flex-col min-w-0 ${isUser ? 'items-end' : 'items-start'}`}>
          <div
            className={`px-4 py-3 rounded-2xl break-words w-full overflow-hidden ${
              isUser
                ? 'theme-button text-white rounded-tr-sm'
                : 'theme-panel theme-heading rounded-tl-sm'
            }`}
          >
            <div className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {message.content}
            </div>
          </div>

          <div className="text-[11px] mt-1 font-medium theme-subtle px-1">
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
