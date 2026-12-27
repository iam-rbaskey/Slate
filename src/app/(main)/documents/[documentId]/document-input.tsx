'use client';

import { Loader2Icon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BsCloudCheck, BsCloudSlash } from 'react-icons/bs';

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

  const showLoader = saveStatus === 'saving';
  const showError = saveStatus === 'error';

  return (
    <div className="flex min-w-0 items-center gap-2">
      {isEditing ? (
        <form onSubmit={handleSubmit} className="relative w-fit max-w-[40ch] sm:max-w-[50ch]">
          <span className="invisible whitespace-pre px-1.5 text-lg">{value || ' '}</span>
          <input
            ref={inputRef}
            aria-label="Document title"
            value={value}
            onChange={onChange}
            onBlur={commitTitle}
            onKeyDown={handleKeyDown}
            className="absolute inset-0 truncate bg-transparent px-1.5 text-lg text-black"
          />
        </form>
      ) : (
        <button
          type="button"
          title="Click to rename"
          onClick={() => {
            setValue(doc.title);
            setIsEditing(true);

            setTimeout(() => {
              inputRef.current?.focus();
            }, 0);
          }}
          className="max-w-[40ch] cursor-pointer truncate px-1.5 text-left text-lg sm:max-w-[50ch]"
        >
          {doc.title}
        </button>
      )}

      {showError && <BsCloudSlash className="size-4 shrink-0" aria-label="Save error" title="Save error" />}
      {!showError && !showLoader && <BsCloudCheck className="shrink-0" aria-label="Saved locally" title="Saved locally" />}
      {showLoader && (
        <span aria-label="Saving" title="Saving" className="inline-flex shrink-0">
          <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
        </span>
      )}
    </div>
  );
};
