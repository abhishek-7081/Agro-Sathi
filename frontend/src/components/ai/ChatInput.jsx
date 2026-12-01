import { useState, useRef } from 'react';
import { Send, Mic, Square } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function ChatInput({ onSend, onVoiceSend, disabled }) {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (input.trim() && !disabled) {
      onSend(input);
      setInput('');
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64String = reader.result?.split(',')[1];
          if (onVoiceSend && base64String) {
            onVoiceSend(base64String, 'webm');
          }
        };
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Microphone access denied or error:', err);
      alert(t('ai_chat.mic_error'));
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2.5 items-center">
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={isRecording ? t('ai_chat.recording_audio') : t('ai_chat.placeholder')}
        disabled={isRecording || disabled}
        className={`theme-input flex-1 py-3 ${
          isRecording ? 'border-red-400 text-red-500' : ''
        }`}
      />

      <button
        type="button"
        onClick={isRecording ? stopRecording : startRecording}
        disabled={disabled}
        aria-label={isRecording ? t('dashboard.voice.stop_and_send') : t('dashboard.voice.tap_to_speak')}
        className={`p-3 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
          isRecording
            ? 'bg-red-500 text-white animate-pulse shadow-md'
            : 'theme-button-secondary'
        }`}
      >
        {isRecording ? <Square size={19} fill="currentColor" /> : <Mic size={19} />}
      </button>

      <button
        type="submit"
        disabled={disabled || (!input.trim() && !isRecording)}
        aria-label={t('ai_chat.send')}
        className="theme-button p-3 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Send size={19} />
      </button>
    </form>
  );
}
