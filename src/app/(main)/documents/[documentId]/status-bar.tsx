'use client';

import {
  ListTreeIcon,
  Maximize2Icon,
  MicIcon,
  MicOffIcon,
  Minimize2Icon,
  MinusIcon,
  PilcrowIcon,
  PlusIcon,
  Volume2Icon,
  VolumeXIcon,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { computeDocumentStats } from '@/lib/exporters';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const StatusBar = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const {
    zoom,
    setZoom,
    showFormattingMarks,
    setShowFormattingMarks,
    showOutline,
    setShowOutline,
    focusMode,
    setFocusMode,
    setIsWordCountOpen,
  } = useDocument();

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const stats = useMemo(() => {
    void version;
    if (!editor) return computeDocumentStats('', '', '');
    const { from, to } = editor.state.selection;
    const selectionText = from !== to ? editor.state.doc.textBetween(from, to, ' ') : '';
    return computeDocumentStats(editor.getText(), editor.getHTML(), selectionText);
  }, [editor, version]);

  const toggleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.error('Read Aloud is not supported in this browser.');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const text = editor?.getText().trim();
    if (!text) {
      toast.info('Add some text to read aloud.');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const toggleDictation = () => {
    if (isDictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsDictating(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      toast.error('Voice dictation is not supported in this browser.');
      return;
    }

    const recognition = new RecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const transcript = event.results[i][0].transcript;
          editor?.chain().focus().insertContent(`${transcript} `).run();
        }
      }
    };
    recognition.onerror = () => {
      setIsDictating(false);
      toast.error('Voice dictation stopped.');
    };
    recognition.onend = () => {
      setIsDictating(false);
    };

    recognitionRef.current = recognition;
    setIsDictating(true);
    recognition.start();
  };

  return (
    <footer className="fixed inset-x-0 bottom-0 z-20 flex h-8 items-center justify-between gap-2 border-t bg-slate-50 px-3 text-[11px] text-slate-600 print:hidden">
      <div className="flex items-center gap-3 overflow-hidden">
        <span className="shrink-0 font-medium">Page 1 of {stats.estimatedPages}</span>

        <button
          type="button"
          onClick={() => setIsWordCountOpen(true)}
          title="Open word count details"
          className="shrink-0 rounded px-1.5 py-0.5 hover:bg-slate-200/70"
        >
          {stats.selectionWords > 0 ? `${stats.selectionWords} of ${stats.words} words` : `${stats.words} words`}
        </button>

        <span className="hidden shrink-0 sm:inline">{stats.characters} chars</span>
        <span className="hidden shrink-0 md:inline">~{stats.readingMinutes} min read</span>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          title={isSpeaking ? 'Stop reading aloud' : 'Read aloud'}
          aria-label={isSpeaking ? 'Stop reading aloud' : 'Read aloud'}
          onClick={toggleReadAloud}
          className={cn('rounded p-1 hover:bg-slate-200/70', isSpeaking && 'bg-indigo-100 text-indigo-700')}
        >
          {isSpeaking ? <VolumeXIcon className="size-3.5" /> : <Volume2Icon className="size-3.5" />}
        </button>

        <button
          type="button"
          title={isDictating ? 'Stop dictation' : 'Voice dictation'}
          aria-label={isDictating ? 'Stop dictation' : 'Voice dictation'}
          onClick={toggleDictation}
          className={cn('rounded p-1 hover:bg-slate-200/70', isDictating && 'bg-rose-100 text-rose-700')}
        >
          {isDictating ? <MicOffIcon className="size-3.5" /> : <MicIcon className="size-3.5" />}
        </button>

        <button
          type="button"
          title="Show/hide formatting marks (¶)"
          aria-label="Toggle formatting marks"
          aria-pressed={showFormattingMarks}
          onClick={() => setShowFormattingMarks(!showFormattingMarks)}
          className={cn('rounded p-1 hover:bg-slate-200/70', showFormattingMarks && 'bg-indigo-100 text-indigo-700')}
        >
          <PilcrowIcon className="size-3.5" />
        </button>

        <button
          type="button"
          title="Toggle navigation outline"
          aria-label="Toggle navigation outline"
          aria-pressed={showOutline}
          onClick={() => setShowOutline(!showOutline)}
          className={cn('hidden rounded p-1 hover:bg-slate-200/70 md:inline-flex', showOutline && 'bg-indigo-100 text-indigo-700')}
        >
          <ListTreeIcon className="size-3.5" />
        </button>

        <button
          type="button"
          title={focusMode ? 'Exit focus mode' : 'Focus mode'}
          aria-label={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
          aria-pressed={focusMode}
          onClick={() => setFocusMode(!focusMode)}
          className={cn('rounded p-1 hover:bg-slate-200/70', focusMode && 'bg-indigo-100 text-indigo-700')}
        >
          {focusMode ? <Minimize2Icon className="size-3.5" /> : <Maximize2Icon className="size-3.5" />}
        </button>

        <div className="ml-2 hidden items-center gap-1 sm:flex">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom(Math.max(50, zoom - 10))}
            className="rounded p-0.5 hover:bg-slate-200/70"
          >
            <MinusIcon className="size-3" />
          </button>

          <input
            type="range"
            min={50}
            max={200}
            step={5}
            aria-label="Zoom level"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="h-1 w-20 cursor-pointer accent-indigo-600"
          />

          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom(Math.min(200, zoom + 10))}
            className="rounded p-0.5 hover:bg-slate-200/70"
          >
            <PlusIcon className="size-3" />
          </button>

          <button
            type="button"
            title="Reset zoom to 100%"
            onClick={() => setZoom(100)}
            className="w-9 rounded px-1 py-0.5 text-center font-medium hover:bg-slate-200/70"
          >
            {zoom}%
          </button>
        </div>
      </div>
    </footer>
  );
};
