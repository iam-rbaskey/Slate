import { FullscreenLoader } from '@/components/fullscreen-loader';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { DocumentSummary } from '@/types/document';

import { DocumentRow } from './document-row';

export type DocumentsTableStatus = 'loading' | 'loadingMore' | 'canLoadMore' | 'exhausted';

interface DocumentsTableProps {
  documents: DocumentSummary[];
  loadMore: () => void;
  status: DocumentsTableStatus;
  onChanged: () => void;
}

export const DocumentsTable = ({ documents, loadMore, status, onChanged }: DocumentsTableProps) => {
  return (
    <div className="mx-auto flex max-w-screen-xl flex-col gap-5 px-6 py-6 sm:px-12 md:px-16">
      {status === 'loading' ? (
        <FullscreenLoader className="h-24 min-h-full" />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow className="border-none hover:bg-transparent">
                <TableHead>&nbsp;</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Storage</TableHead>
                <TableHead className="hidden md:table-cell">Updated</TableHead>
                <TableHead className="text-right">&nbsp;</TableHead>
              </TableRow>
            </TableHeader>

            {documents.length === 0 ? (
              <TableBody>
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No documents found.
                  </TableCell>
                </TableRow>
              </TableBody>
            ) : (
              <TableBody>
                {documents.map((document) => (
                  <DocumentRow key={document.id} document={document} onChanged={onChanged} />
                ))}
              </TableBody>
            )}
          </Table>

          {documents.length > 0 && (
            <div className="flex items-center justify-center">
              <Button variant="ghost" size="sm" onClick={loadMore} disabled={status !== 'canLoadMore'}>
                {status === 'loadingMore' || status === 'canLoadMore' ? 'Load more' : 'End of results'}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
