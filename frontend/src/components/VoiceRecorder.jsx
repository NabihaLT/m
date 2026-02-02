import React, { useState, useEffect, useRef } from 'react';
import { FiMic, FiSquare, FiX } from 'react-icons/fi';

function VoiceRecorder({ onStop, onCancel }) {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    startRecording();
    return () => {
      stopRecording(true);
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Set up audio analyser for visualization
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      // Start visualizing
      visualize();

      // Set up media recorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm'
      });

      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        onStop(audioBlob);
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);

      // Start duration timer
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);

    } catch (error) {
      console.error('Error starting recording:', error);
      onCancel();
    }
  };

  const visualize = () => {
    if (!analyserRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    // Calculate average level
    const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
    setAudioLevel(average / 255);

    animationFrameRef.current = requestAnimationFrame(visualize);
  };

  const stopRecording = (cancel = false) => {
    // Clear timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    // Cancel animation frame
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    // Stop media recorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      if (cancel) {
        mediaRecorderRef.current.ondataavailable = null;
        mediaRecorderRef.current.onstop = null;
      }
      mediaRecorderRef.current.stop();
    }

    // Stop all tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    setIsRecording(false);

    if (cancel) {
      onCancel();
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Recording indicator */}
          <div className="relative">
            <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center recording-pulse">
              <FiMic className="w-6 h-6 text-white" />
            </div>
            {/* Audio level indicator */}
            <div
              className="absolute inset-0 rounded-full border-4 border-red-300"
              style={{
                transform: `scale(${1 + audioLevel * 0.3})`,
                opacity: 0.5 + audioLevel * 0.5,
                transition: 'transform 0.1s, opacity 0.1s'
              }}
            />
          </div>

          <div>
            <p className="font-medium text-red-700">Spelar in...</p>
            <p className="text-sm text-red-600">{formatDuration(duration)}</p>
          </div>

          {/* Waveform visualization */}
          <div className="flex items-center gap-1 h-8">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="w-1 bg-red-400 rounded-full waveform-bar"
                style={{
                  height: `${Math.max(4, audioLevel * 32)}px`,
                  animationDelay: `${i * 0.1}s`
                }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => stopRecording(true)}
            className="p-2 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
            title="Avbryt"
          >
            <FiX className="w-5 h-5" />
          </button>
          <button
            onClick={() => stopRecording(false)}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            <FiSquare className="w-4 h-4" />
            Stoppa
          </button>
        </div>
      </div>
    </div>
  );
}

export default VoiceRecorder;
