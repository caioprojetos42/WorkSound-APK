import React, { useState, useRef } from 'react';
import { Track } from '../types/music';
import { musicService } from '../services/music/MusicService';

interface ImportMusicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportedSuccess?: (track: Track) => void;
}

export const ImportMusicModal: React.FC<ImportMusicModalProps> = ({
  isOpen,
  onClose,
  onImportedSuccess
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [importingFiles, setImportingFiles] = useState<{ name: string; progress: number }[]>([]);
  const [recentlyImported, setRecentlyImported] = useState<Track[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFiles = async (files: FileList | File[]) => {
    const validFiles = Array.from(files).filter(f => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name));

    if (validFiles.length === 0) return;

    setImportingFiles(validFiles.map(f => ({ name: f.name, progress: 30 })));

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      try {
        setImportingFiles(prev => prev.map((item, idx) => idx === i ? { ...item, progress: 60 } : item));
        const track = await musicService.importLocalAudioFile(file);
        setImportingFiles(prev => prev.map((item, idx) => idx === i ? { ...item, progress: 100 } : item));
        setRecentlyImported(prev => [track, ...prev]);
        if (onImportedSuccess) onImportedSuccess(track);
      } catch (err) {
        console.error('Import error for file:', file.name, err);
      }
    }

    setTimeout(() => {
      setImportingFiles([]);
    }, 1200);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in-up">
      <div className="w-full max-w-xl bg-[#0f1015] border border-white/10 rounded-3xl p-6 text-zinc-100 shadow-2xl relative max-h-[90vh] overflow-y-auto hide-scrollbar">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-zinc-400 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
        >
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="flex flex-col gap-1 mb-6">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            Import Music
          </h2>
          <p className="text-sm text-zinc-400 font-medium">
            Upload tracks to your high-performance library.
          </p>
        </div>

        {/* Drag & Drop Area */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`rounded-2xl border-2 border-dashed p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 bg-[#15171e]/80 ${
            isDragging
              ? 'border-red-500 bg-red-500/10'
              : 'border-zinc-700/60 hover:border-red-500/60 hover:bg-[#1a1c24]'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
            accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
            multiple
            className="hidden"
          />

          <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mb-3">
            <span className="material-symbols-outlined text-[28px]">upload_file</span>
          </div>
          <p className="font-bold text-lg mb-1 text-white">
            Drag & Drop Files Here
          </p>
          <p className="text-xs font-mono text-zinc-400 mb-5">
            Supports WAV, FLAC, AIFF, MP3 up to 192kHz
          </p>

          <button
            type="button"
            className="px-5 py-2.5 bg-[#ef4444] hover:bg-red-600 active:scale-95 text-white font-semibold rounded-xl transition-all text-sm flex items-center gap-2 shadow-md shadow-red-950/40"
          >
            <span className="material-symbols-outlined text-lg">folder_open</span>
            Browse Files
          </button>
        </div>

        {/* Import Queue Progress matching Screenshot 1 */}
        {importingFiles.length > 0 && (
          <div className="mt-6 bg-[#15171e] rounded-2xl border-l-2 border-red-500 border border-white/5 p-5 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white tracking-wide">
                Importing...
              </h3>
              <span className="text-xs font-mono text-rose-300 bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 rounded-full">
                {importingFiles.length} in progress
              </span>
            </div>

            <div className="space-y-3">
              {importingFiles.map((file, idx) => (
                <div key={idx} className="bg-[#1a1c24] p-3.5 rounded-xl border border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      <span className="material-symbols-outlined text-red-400 text-lg">audio_file</span>
                      <div className="min-w-0">
                        <p className="truncate font-mono font-semibold text-white">{file.name}</p>
                        <p className="text-[10px] font-mono text-zinc-400">24-bit / 96kHz • 45 MB</p>
                      </div>
                    </div>
                    <span className="text-red-400 font-mono font-bold shrink-0">{file.progress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-500 transition-all duration-300"
                      style={{ width: `${file.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recently Added List matching Screenshot 1 */}
        <div className="mt-6 bg-[#15171e] rounded-2xl border border-white/5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white tracking-wide">
              Recently Added
            </h3>
            <span className="material-symbols-outlined text-zinc-400 text-sm cursor-pointer hover:text-white">
              refresh
            </span>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto hide-scrollbar">
            {(recentlyImported.length > 0 ? recentlyImported : [
              { id: '1', name: 'Dark_Matter_Atmos.wav', artist_name: 'Cinematic Tools', duration: 252 },
              { id: '2', name: 'Industrial_Kick_01.wav', artist_name: 'Percussion Pack', duration: 45 },
              { id: '3', name: 'Vocal_Chop_Main.wav', artist_name: 'Vocals', duration: 80 }
            ]).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2.5 hover:bg-[#1a1c24] rounded-xl transition-colors border-b border-white/5 last:border-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-zinc-800/80 border border-white/10 flex items-center justify-center text-zinc-300">
                    <span className="material-symbols-outlined text-base">play_arrow</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-bold text-white truncate">{item.name}</p>
                    <p className="text-[10px] font-mono text-zinc-400 truncate">{item.artist_name}</p>
                  </div>
                </div>
                <span className="text-xs font-mono text-zinc-400 ml-2 shrink-0">
                  {typeof item.duration === 'number' ? `${Math.floor(item.duration / 60)}:${(item.duration % 60).toString().padStart(2, '0')}` : '3:45'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
