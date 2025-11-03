import { GalleryCard } from './GalleryCard';
import { GeneratedContent } from '@/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface GalleryProps {
  items: GeneratedContent[];
  loading: boolean;
  currentPage: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onStar: (id: string) => void;
  onDownload: (id: string) => void;
  onDelete: (id: string) => void;
}

export const Gallery = ({
  items,
  loading,
  currentPage,
  totalCount,
  pageSize,
  onPageChange,
  onStar,
  onDownload,
  onDelete,
}: GalleryProps) => {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const hasNextPage = currentPage < totalPages;
  const hasPrevPage = currentPage > 1;

  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: pageSize }).map((_, index) => (
          <Skeleton key={index} className="aspect-[4/3] w-full" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-muted/20 py-12 text-center">
        <p className="text-xs text-muted-foreground">
          No generated content yet. Run a generation to see results here.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {items.map((item) => (
          <GalleryCard
            key={item.id}
            item={item}
            onStar={onStar}
            onDownload={onDownload}
            onDelete={onDelete}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-sm">
          <p className="text-muted-foreground">
            {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, totalCount)} of{' '}
            {totalCount}
          </p>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={!hasPrevPage}
              className="h-8 w-8 rounded-none p-0 text-base"
            >
              ‹
            </Button>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={(event) => {
                const page = Number(event.target.value);
                if (Number.isFinite(page) && page >= 1 && page <= totalPages) {
                  onPageChange(page);
                }
              }}
              className="h-8 w-12 border bg-background px-1 text-center text-sm outline-none focus:ring-1 focus:ring-primary"
            />
            <span className="text-sm text-muted-foreground">/ {totalPages}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={!hasNextPage}
              className="h-8 w-8 rounded-none p-0 text-base"
            >
              ›
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
