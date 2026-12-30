'use client';

import { BookIcon, GlobeIcon, PlusIcon, SparklesIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ThemedSelect } from '@/components/ui/themed-select';
import {
  type AutoCorrectRule,
  DEFAULT_AUTOCORRECT_RULES,
  analyzeText,
  loadAutoCorrectRules,
  loadCustomDictionary,
  lookupSynonyms,
  saveAutoCorrectRules,
  saveCustomDictionary,
} from '@/lib/proofing';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

interface ProofingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ProofingDialog = ({ open, onOpenChange }: ProofingDialogProps) => {
  const editor = useEditorStore((state) => state.editor);
  const [tab, setTab] = useState<'review' | 'thesaurus' | 'dictionary' | 'autocorrect' | 'translate'>('review');
  const [dict, setDict] = useState<string[]>([]);
  const [newWord, setNewWord] = useState('');
  const [rules, setRules] = useState<AutoCorrectRule[]>(DEFAULT_AUTOCORRECT_RULES);
  const [newTrigger, setNewTrigger] = useState('');
  const [newReplacement, setNewReplacement] = useState('');
  const [synonymQuery, setSynonymQuery] = useState('');
  const [targetLang, setTargetLang] = useState('Spanish');

  useEffect(() => {
    if (!open) return;
    setDict(loadCustomDictionary());
    setRules(loadAutoCorrectRules());
    const sel =
      editor && !editor.state.selection.empty
        ? editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ')
        : '';
    if (sel) setSynonymQuery(sel.trim().split(/\s+/)[0]);
  }, [open, editor]);

  const report = useMemo(() => {
    if (!open || !editor || editor.isDestroyed || !editor.schema) return analyzeText('');
    return analyzeText(editor.getText(), dict);
  }, [open, editor, dict]);

  const synonyms = useMemo(() => lookupSynonyms(synonymQuery), [synonymQuery]);

  const addDictWord = () => {
    const clean = newWord.trim().toLowerCase();
    if (!clean || dict.includes(clean)) return;
    const next = [...dict, clean];
    setDict(next);
    saveCustomDictionary(next);
    setNewWord('');
  };

  const addRule = () => {
    if (!newTrigger.trim() || !newReplacement.trim()) return;
    const next = [...rules, { trigger: newTrigger.trim(), replacement: newReplacement.trim() }];
    setRules(next);
    saveAutoCorrectRules(next);
    setNewTrigger('');
    setNewReplacement('');
    toast.success('AutoCorrect rule saved.');
  };

  const copyTranslationPrompt = async () => {
    const text = editor?.getText().trim() ?? '';
    if (!text) {
      toast.info('Document is empty.');
      return;
    }
    try {
      await navigator.clipboard.writeText(
        `Translate the following text into ${targetLang}, preserving tone and paragraph breaks:\n\n${text}`,
      );
      toast.success(`Copied translation prompt (${targetLang}) to clipboard.`);
    } catch {
      toast.error('Clipboard unavailable.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[84vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SparklesIcon className="size-4 text-indigo-600" />
            Writing Assistant, Proofing & Translate
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-1 border-b pb-2">
          {(
            [
              ['review', 'Grammar & Readability'],
              ['thesaurus', 'Thesaurus'],
              ['dictionary', 'Dictionary'],
              ['autocorrect', 'AutoCorrect'],
              ['translate', 'Translate'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition',
                tab === id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'review' && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-md border bg-slate-50 p-2.5">
                <span className="text-slate-500">Readability</span>
                <p className="text-lg font-bold text-indigo-700">{report.fleschScore}/100</p>
              </div>
              <div className="rounded-md border bg-slate-50 p-2.5">
                <span className="text-slate-500">Reading Level</span>
                <p className="mt-1 font-semibold text-slate-800">{report.gradeLevel}</p>
              </div>
              <div className="rounded-md border bg-slate-50 p-2.5">
                <span className="text-slate-500">Avg. Sentence</span>
                <p className="text-lg font-bold text-slate-800">{report.avgWordsPerSentence} w</p>
              </div>
            </div>

            {report.issues.length === 0 ? (
              <p className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-center font-medium text-emerald-800">
                No grammar, repetition, passive voice, or clarity issues detected!
              </p>
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto">
                {report.issues.map((issue) => (
                  <li key={issue.id} className="rounded-md border bg-white p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                        {issue.category}
                      </span>
                      {issue.suggestion && <span className="font-mono text-[11px] text-emerald-700">→ {issue.suggestion}</span>}
                    </div>
                    <p className="mt-1 font-medium text-slate-900">“{issue.snippet}”</p>
                    <p className="text-slate-500">{issue.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'thesaurus' && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <BookIcon className="size-4 text-slate-500" />
              <Input
                value={synonymQuery}
                onChange={(e) => setSynonymQuery(e.target.value)}
                placeholder="Type a word (e.g. important, fast, good, clear)..."
                className="h-8 text-xs"
              />
            </div>

            {synonyms.length === 0 ? (
              <p className="py-4 text-center text-muted-foreground">
                {synonymQuery ? 'No built-in synonyms found for that word.' : 'Select a word in your document or type one above.'}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {synonyms.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => {
                      if (editor && !editor.state.selection.empty) {
                        editor.chain().focus().insertContent(word).run();
                        toast.success(`Replaced with "${word}".`);
                        onOpenChange(false);
                      } else {
                        void navigator.clipboard.writeText(word);
                        toast.success(`Copied "${word}".`);
                      }
                    }}
                    className="rounded-full border bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
                  >
                    {word}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'dictionary' && (
          <div className="space-y-3 text-xs">
            <p className="text-muted-foreground">Words in your personal dictionary are ignored during proofing checks.</p>
            <div className="flex gap-2">
              <Input
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Add custom word..."
                className="h-8 text-xs"
              />
              <Button type="button" size="sm" onClick={addDictWord}>
                <PlusIcon className="mr-1 size-3.5" /> Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {dict.map((word) => (
                <span key={word} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5">
                  {word}
                  <button
                    type="button"
                    onClick={() => {
                      const next = dict.filter((w) => w !== word);
                      setDict(next);
                      saveCustomDictionary(next);
                    }}
                    className="text-slate-500 hover:text-rose-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {tab === 'autocorrect' && (
          <div className="space-y-3 text-xs">
            <p className="text-muted-foreground">
              Runs automatically as you type (disabled inside code blocks). Smart curly quotes are also active.
            </p>
            <div className="flex gap-2">
              <Input
                value={newTrigger}
                onChange={(e) => setNewTrigger(e.target.value)}
                placeholder="When typing..."
                className="h-8 text-xs"
              />
              <Input
                value={newReplacement}
                onChange={(e) => setNewReplacement(e.target.value)}
                placeholder="Replace with..."
                className="h-8 text-xs"
              />
              <Button type="button" size="sm" onClick={addRule}>
                Add
              </Button>
            </div>
            <ul className="max-h-60 divide-y overflow-y-auto rounded-md border">
              {rules.map((r, idx) => (
                <li key={`${r.trigger}-${idx}`} className="flex items-center justify-between px-3 py-1.5">
                  <span>
                    <code className="rounded bg-slate-100 px-1.5 py-0.5">{r.trigger}</code> → <strong>{r.replacement}</strong>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-6 text-rose-500"
                    onClick={() => {
                      const next = rules.filter((_, i) => i !== idx);
                      setRules(next);
                      saveAutoCorrectRules(next);
                    }}
                  >
                    <Trash2Icon className="size-3" />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === 'translate' && (
          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-2 rounded-md border border-indigo-200 bg-indigo-50 p-3 text-indigo-950">
              <GlobeIcon className="mt-0.5 size-4 shrink-0 text-indigo-600" />
              <p>
                For privacy, Slate never sends your document text to external translation APIs silently. Pick a language to copy a
                ready-to-paste translation prompt into your preferred translator.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ThemedSelect
                ariaLabel="Target language"
                value={targetLang}
                onValueChange={setTargetLang}
                className="flex-1"
                options={['Spanish', 'French', 'German', 'Hindi', 'Japanese', 'Portuguese', 'Chinese (Simplified)', 'Arabic'].map(
                  (lang) => ({ value: lang, label: lang }),
                )}
              />
              <Button type="button" size="sm" onClick={() => void copyTranslationPrompt()}>
                Copy for Translation
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
