'use client';
import { useEffect, useRef, useState } from 'react';

type Persona = { id: string; name: string; hint: string };
const PERSONAS: Persona[] = [
  { id: 'first_date_v1', name: 'The First Date', hint: 'warm, curious' },
  { id: 'interviewer_v1', name: 'The Interviewer', hint: 'professional' },
  { id: 'empathetic_friend_v1', name: 'The Empathetic Friend', hint: 'supportive' },
  { id: 'stranger_train_v1', name: 'The Stranger on a Train', hint: 'philosophical' },
];

export default function Home() {
  const [persona, setPersona] = useState(PERSONAS[0].id);
  const [recording, setRecording] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const logMsg = (m: string) =>
    setLog((prev) => [new Date().toLocaleTimeString() + '  ' + m, ...prev].slice(0, 50));

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_AURA_WS_URL || 'ws://localhost:8080/ws/audio';
    const ws = new WebSocket(url);
    ws.onopen = () => logMsg('WS connected');
    ws.onclose = () => logMsg('WS closed');
    ws.onerror = () => logMsg('WS error');
    ws.onmessage = (e) => {
      if (typeof e.data === 'string') logMsg(`server: ${e.data}`);
    };
    wsRef.current = ws;
    return () => ws.close();
  }, []);

  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
    rec.ondataavailable = (evt) => {
      if (evt.data.size > 0 && wsRef.current?.readyState === 1) {
        wsRef.current.send(evt.data);
      }
    };
    rec.start(100);
    mediaRecorderRef.current = rec;
    setRecording(true);
    wsRef.current?.send(JSON.stringify({ type: 'start', personaId: persona }));
    logMsg('Recording started');
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    setRecording(false);
    wsRef.current?.send(JSON.stringify({ type: 'end' }));
    logMsg('Recording stopped');
  };

  return (
    <main className="min-h-screen p-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-4">Aura — Emotionally Intelligent Voice Companion</h1>
      <div className="grid gap-4">
        <div className="p-4 border rounded-xl">
          <label className="block text-sm mb-1">Persona</label>
          <select
            value={persona}
            onChange={(e) => setPersona(e.target.value)}
            className="border p-2 rounded w-full"
          >
            {PERSONAS.map((p) => (
              <option key={p.id} value={p.id}>{p.name} — {p.hint}</option>
            ))}
          </select>
        </div>

        <div className="p-4 border rounded-xl flex items-center gap-3">
          {!recording ? (
            <button onClick={startRecording} className="px-4 py-2 rounded bg-black text-white">
              Hold to Talk (Click to start)
            </button>
          ) : (
            <button onClick={stopRecording} className="px-4 py-2 rounded bg-gray-200">
              Stop
            </button>
          )}
          <span className="text-sm opacity-70">{recording ? 'Streaming mic → server…' : 'Idle'}</span>
        </div>

        <div className="p-4 border rounded-xl">
          <div className="text-sm font-medium mb-2">Session Log</div>
          <pre className="text-xs whitespace-pre-wrap">{log.join('\n')}</pre>
        </div>
      </div>
    </main>
  );
}
