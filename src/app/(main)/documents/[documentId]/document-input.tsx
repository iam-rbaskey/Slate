'use client';

import { Loader2Icon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useDocument } from './document-context';

export const DocumentInput = () => {
  const { document: doc, saveStatus, savePatch, scheduleSave, setTitleLocal } = useDocument();
  const [value, setValue] = useState(doc.title);
  const [isEditing, setIsEditing] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setValue(doc.title);
    }
  }, [doc.title, isEditing]);

  const commitTitle = () => {
    const trimmed = value.trim() || 'Untitled Document';
    setIsEditing(false);
    setValue(trimmed);
    setTitleLocal(trimmed);
    if (trimmed !== doc.title) {
      void savePatch({ title: trimmed });
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    commitTitle();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setValue(doc.title);
      setIsEditing(false);
    }
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setValue(newValue);
    scheduleSave({ title: newValue });
  };

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
      {isEditing ? (
        <form onSubmit={handleSubmit} className="relative w-full min-w-0 max-w-[260px] sm:w-fit sm:max-w-[44ch]">
          <span className="invisible block truncate whitespace-pre px-2 text-[16px] font-semibold sm:text-[18px]">{value || ' '}</span>
          <input
            ref={inputRef}
            aria-label="Document title"
            value={value}
            onChange={onChange}
            onBlur={commitTitle}
            onKeyDown={handleKeyDown}
            className="absolute inset-0 truncate rounded-[8px] border border-[#7272AB] bg-[var(--ws-surface)] px-2 text-[16px] font-semibold text-[var(--ws-text)] focus:outline-none focus:ring-2 focus:ring-[#7272AB]/25 sm:text-[18px]"
          />
        </form>
      ) : (
        <button
          type="button"
          title="Rename document"
          onClick={() => {
            setValue(doc.title);
            setIsEditing(true);
            setTimeout(() => inputRef.current?.focus(), 0);
          }}
          className="min-w-0 max-w-full cursor-pointer truncate rounded-[8px] px-1.5 py-0.5 text-left text-[16px] font-semibold tracking-tight text-[var(--ws-text)] transition-colors duration-150 hover:bg-[var(--control-hover)] sm:max-w-[40ch] sm:px-2 sm:text-[18px]"
        >
          {doc.title}
        </button>
      )}

      <span
        className="inline-flex shrink-0 items-center gap-1.5 text-[13.5px] text-[var(--ws-text-muted)]"
        title={
          saveStatus === 'saving'
            ? 'Saving…'
            : saveStatus === 'offline'
              ? 'Offline — changes are saved locally'
              : saveStatus === 'error'
                ? 'Retrying save…'
                : 'Saved'
        }
      >
        {saveStatus === 'saving' ? (
          <Loader2Icon className="size-3.5 animate-spin text-[#7899D4]" />
        ) : (
          <span
            className="size-2 rounded-full"
            style={{
              backgroundColor: saveStatus === 'saved' ? '#7272AB' : '#7899D4',
            }}
          />
        )}
        <span className="hidden sm:inline">
          {saveStatus === 'saving' ? 'Saving' : saveStatus === 'offline' ? 'Offline' : saveStatus === 'error' ? 'Retry' : 'Saved'}
        </span>
      </span>
    </div>
  );
};
