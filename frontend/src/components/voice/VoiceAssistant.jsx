import { useState, useRef, useCallback } from 'react';
import { Mic, MicOff, X, Loader2, Stars } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { sendVoiceMessage } from '../../services/ai.service';
import { useTranslation } from '../../hooks/useTranslation';

const TARGET_SAMPLE_RATE = 16000;

function audioBufferToWavBlob(buffer) {
  const sampleRate = buffer.sampleRate;
  const numChannels = buffer.numberOfChannels;
  const length = buffer.length;
  const outLength = Math.round((length * TARGET_SAMPLE_RATE) / sampleRate);
  const mono = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const srcIndex = (i * sampleRate) / TARGET_SAMPLE_RATE;
    const srcIdx = Math.min(Math.floor(srcIndex), length - 1);
    let s = 0;
    for (let c = 0; c < numChannels; c++) s += buffer.getChannelData(c)[srcIdx];
    mono[i] = s / numChannels;
  }
  const bitDepth = 16;
  const dataLength = outLength * 2;
  const bufferLength = 44 + dataLength;
  const arrayBuffer = new ArrayBuffer(bufferLength);
  const view = new DataView(arrayBuffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, bufferLength - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, TARGET_SAMPLE_RATE, true);
  view.setUint32(28, TARGET_SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);
  let offset = 44;
  for (let i = 0; i < outLength; i++) {
    const s = Math.max(-1, Math.min(1, mono[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export default function VoiceAssistant() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [canStop, setCanStop] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const minRecordTimerRef = useRef(null);

  const startRecording = useCallback(async () => {
    setError('');
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (blob.size < 2000) {
          setError(t('dashboard.voice.too_short'));
          return;
        }
        let base64;
        let contentType = 'wav';
        try {
          const arrayBuffer = await blob.arrayBuffer();
          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          const decoded = await audioContext.decodeAudioData(arrayBuffer.slice(0));
          const wavBlob = audioBufferToWavBlob(decoded);
          base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result?.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(wavBlob);
          });
        } catch {
          contentType = 'webm';
          base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result?.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        }
        if (!base64) {
          setError(t('dashboard.voice.read_error'));
          return;
        }
        setLoading(true);
        setError('');
        try {
          const data = await sendVoiceMessage(base64, contentType);
          setResult(data);
          if (data.audioBase64) {
            const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
            audio.play().catch(() => {});
          }
        } catch (err) {
          setError(err.response?.data?.message || err.message || t('common.error'));
        } finally {
          setLoading(false);
        }
      };
      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setCanStop(false);
      minRecordTimerRef.current = setTimeout(() => setCanStop(true), 2000);
    } catch {
      setError(t('dashboard.voice.mic_denied'));
    }
  }, [t]);

  const stopRecording = useCallback(() => {
    if (minRecordTimerRef.current) {
      clearTimeout(minRecordTimerRef.current);
      minRecordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    setRecording(false);
    setCanStop(false);
  }, []);

  if (!user) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t('dashboard.voice.title')}
        className={`fixed bottom-8 right-8 z-[60] flex h-14 w-14 items-center justify-center rounded-2xl theme-button text-white shadow-premium-lg transition-all duration-300 ${
          open ? 'rotate-90' : ''
        }`}
      >
        <Mic size={24} />
      </button>

      {open && (
        <div className="fixed bottom-24 right-4 sm:right-8 z-[60] w-[calc(100vw-2rem)] max-w-sm rounded-3xl theme-surface-strong overflow-hidden animate-fade-in-up shadow-premium-xl">
          <div className="hero-glossy p-5 text-white relative">
            <div className="absolute top-0 right-0 p-3 opacity-10">
              <Stars size={52} strokeWidth={1} />
            </div>
            <div className="flex items-center justify-between relative z-10">
              <span className="text-sm font-bold uppercase tracking-wider">
                {t('dashboard.voice.title')}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('common.close')}
                className="p-1 rounded-lg hover:bg-white/20 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-emerald-50/90 text-xs mt-1">{t('dashboard.voice.instruction')}</p>
          </div>

          <div className="p-6 space-y-5">
            {error && (
              <div className="status-danger p-3 rounded-xl text-xs font-semibold">{error}</div>
            )}

            {result && (
              <div className="space-y-3 animate-fade-in">
                {result.transcript && (
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold theme-subtle uppercase tracking-wider">
                      {t('dashboard.voice.you')}
                    </span>
                    <p className="text-sm font-medium theme-heading theme-panel-muted p-3 rounded-2xl">
                      {result.transcript}
                    </p>
                  </div>
                )}
                {result.reply && (
                  <div className="flex flex-col gap-1 items-end">
                    <span className="text-[10px] font-bold theme-brand-text uppercase tracking-wider">
                      {t('dashboard.voice.assistant')}
                    </span>
                    <p className="text-sm font-medium text-white theme-button p-3.5 rounded-2xl rounded-tr-sm">
                      {result.reply}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col items-center gap-4">
              {loading ? (
                <div className="flex flex-col items-center gap-2 py-4 theme-brand-text">
                  <Loader2 size={28} className="animate-spin" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {t('dashboard.voice.processing')}
                  </span>
                </div>
              ) : recording ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="relative">
                    <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-25" />
                    <button
                      type="button"
                      onClick={stopRecording}
                      disabled={!canStop}
                      className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-full transition-all ${
                        canStop
                          ? 'bg-red-500 text-white shadow-lg'
                          : 'theme-panel-muted theme-subtle cursor-not-allowed'
                      }`}
                    >
                      <MicOff size={26} />
                    </button>
                  </div>
                  <span className="text-xs font-bold text-red-500 uppercase tracking-wider">
                    {canStop ? t('dashboard.voice.stop_and_send') : t('dashboard.voice.speak_wait')}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={startRecording}
                    className="flex h-16 w-16 items-center justify-center rounded-full theme-button text-white shadow-premium-lg"
                  >
                    <Mic size={26} />
                  </button>
                  <span className="text-xs font-bold theme-brand-text uppercase tracking-wider">
                    {t('dashboard.voice.tap_to_speak')}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
