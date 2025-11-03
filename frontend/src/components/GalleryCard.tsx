import { useState } from 'react';
import {
  Star,
  Download,
  Trash2,
  FileAudio2,
  FileText,
  Video,
  Image as ImageIcon,
  File,
} from 'lucide-react';

import { GeneratedContent } from '@/types';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ContentDetailDialog } from './ImageDetailModal';

interface GalleryCardProps {
  item: GeneratedContent;
  onStar: (id: string) => void;
  onDownload: (id: string) => void;
  onDelete: (id: string) => void;
}

const ThumbnailIcon = ({ contentType }: { contentType: string }) => {
  if (contentType.startsWith('image/')) return <ImageIcon className="h-10 w-10" />;
  if (contentType.startsWith('audio/')) return <FileAudio2 className="h-10 w-10" />;
  if (contentType.startsWith('video/')) return <Video className="h-10 w-10" />;
  if (contentType.startsWith('text/')) return <FileText className="h-10 w-10" />;
  return <File className="h-10 w-10" />;
};

export const GalleryCard = ({ item, onStar, onDownload, onDelete }: GalleryCardProps) => {
  const [openDetail, setOpenDetail] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isImage = item.contentType.startsWith('image/');
  const thumbnailSrc = isImage ? item.previewUrl ?? item.fileUrl : undefined;

  return (
    <>
      <div className="group relative overflow-hidden bg-card transition-shadow duration-300 hover:shadow-lg">
        <button
          type="button"
          className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden"
          onClick={() => setOpenDetail(true)}
        >
          {thumbnailSrc ? (
            <img
              src={thumbnailSrc}
              alt={item.prompt}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted/30 text-muted-foreground transition-colors duration-300 group-hover:bg-muted/40">
              <ThumbnailIcon contentType={item.contentType} />
              <span className="text-[10px] uppercase tracking-wide">
                {item.contentType}
              </span>
            </div>
          )}

          <div className="absolute right-2 top-2 flex flex-col gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              size="sm"
              variant="secondary"
              className="h-7 w-7 rounded-none p-0 shadow-md"
              onClick={(event) => {
                event.stopPropagation();
                onDownload(item.id);
              }}
            >
              <Download className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-7 w-7 rounded-none p-0 shadow-md"
              onClick={(event) => {
                event.stopPropagation();
                onStar(item.id);
              }}
            >
              <Star className={`h-3.5 w-3.5 ${item.starred ? 'fill-current' : ''}`} />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-7 w-7 rounded-none p-0 shadow-md"
              onClick={(event) => {
                event.stopPropagation();
                setConfirmDelete(true);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </button>

        <div className="border-t p-2 text-left">
          <p className="line-clamp-2 text-xs font-medium text-foreground">{item.prompt || 'Untitled content'}</p>
          <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
            {item.contentType}
          </p>
        </div>
      </div>

      <ContentDetailDialog
        item={item}
        open={openDetail}
        onClose={() => setOpenDetail(false)}
        onStar={onStar}
        onDownload={onDownload}
        onDelete={onDelete}
      />

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-sm">Remove entry?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              This moves the run to your archive. Downloads will no longer appear in the
              gallery.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-8 text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onDelete(item.id);
                setConfirmDelete(false);
              }}
              className="h-8 text-xs bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
