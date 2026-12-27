import { format } from 'date-fns';
import { FileCode2Icon, FileJsonIcon, FileTextIcon, HardDriveIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { SiGoogledocs } from 'react-icons/si';

import { TableCell, TableRow } from '@/components/ui/table';
import type { DocumentSummary } from '@/types/document';

import { DocumentMenu } from './document-menu';

interface DocumentRowProps {
  document: DocumentSummary;
  onChanged: () => void;
}

const KindBadge = ({ kind, language }: { kind?: DocumentSummary['kind']; language?: string }) => {
  if (kind === 'json') {
    return (
      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-amber-800">JSON</span>
    );
  }
  if (kind === 'markdown') {
    return (
      <span className="ml-2 rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-indigo-800">MD</span>
    );
  }
  if (kind === 'code') {
    return (
      <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-800">
        {language || 'CODE'}
      </span>
    );
  }
  return null;
};

export const DocumentRow = ({ document, onChanged }: DocumentRowProps) => {
  const router = useRouter();

  const onNewTabClick = () => {
    window.open(`/documents/${document.id}`, '_blank', 'noopener,noreferrer');
  };

  const onRowClick = () => {
    router.push(`/documents/${document.id}`);
  };

  return (
    <TableRow onClick={onRowClick} className="cursor-pointer">
      <TableCell className="w-[50px]">
        {document.kind === 'json' ? (
          <FileJsonIcon className="size-6 text-amber-600" />
        ) : document.kind === 'markdown' ? (
          <FileTextIcon className="size-6 text-indigo-600" />
        ) : document.kind === 'code' ? (
          <FileCode2Icon className="size-6 text-slate-700" />
        ) : (
          <SiGoogledocs className="size-6 fill-blue-500" />
        )}
      </TableCell>

      <TableCell className="font-medium md:w-[45%]">
        <span className="inline-flex items-center">
          <span>{document.title}</span>
          <KindBadge kind={document.kind} language={document.language} />
        </span>
      </TableCell>
      <TableCell className="hidden text-muted-foreground md:table-cell">
        <div className="flex items-center gap-2">
          <HardDriveIcon className="size-4" />
          Local
        </div>
      </TableCell>

      <TableCell className="hidden text-muted-foreground md:table-cell">{format(new Date(document.updatedAt), 'MMM dd, yyyy')}</TableCell>

      <TableCell className="text-right">
        <DocumentMenu documentId={document.id} title={document.title} onNewTab={onNewTabClick} onChanged={onChanged} />
      </TableCell>
    </TableRow>
  );
};
