import {
  Download,
  Star,
  Trash2,
  X,
  FileAudio2,
  FileText,
  Video,
  Image as ImageIcon,
  File,
} from 'lucide-react';

import { GeneratedContent } from '@/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ContentDetailDialogProps {
  item: GeneratedContent | null;
  open: boolean;
  onClose: () => void;
  onStar: (id: string) => void;
  onDownload: (id: string) => void;
  onDelete: (id: string) => void;
}

const formatBytes = (value: number): string => {
  if (!Number.isFinite(value) || value <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  return `${(value / Math.pow(1024, exponent)).toFixed(1)} ${units[exponent]}`;
};

const formatTimestamp = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString();
};

const PreviewIcon = ({ contentType }: { contentType: string }) => {
  if (contentType.startsWith('image/')) return <ImageIcon className="h-12 w-12" />;
  if (contentType.startsWith('audio/')) return <FileAudio2 className="h-12 w-12" />;
  if (contentType.startsWith('video/')) return <Video className="h-12 w-12" />;
  if (contentType.startsWith('text/')) return <FileText className="h-12 w-12" />;
  return <File className="h-12 w-12" />;
};

const renderPreview = (item: GeneratedContent) => {
  if (item.contentType.startsWith('image/')) {
    const src = item.previewUrl ?? item.fileUrl;
    return (
      <img
        src={src}
        alt={item.prompt}
        className="max-h-full max-w-full object-contain"
      />
    );
  }

  if (item.contentType.startsWith('audio/')) {
    return <audio controls src={item.fileUrl} className="w-full" />;
  }

  if (item.contentType.startsWith('video/')) {
    return <video controls src={item.fileUrl} className="h-full max-h-full w-full rounded-none bg-black" />;
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
      <PreviewIcon contentType={item.contentType} />
      <p className="text-xs text-center max-w-xs">
        Download the file to view the generated content.
      </p>
    </div>
  );
};

export const ContentDetailDialog = ({
  item,
  open,
  onClose,
  onStar,
  onDownload,
  onDelete,
}: ContentDetailDialogProps) => {
  if (!item) return null;

  const handleDelete = () => {
    if (window.confirm('Delete this entry? This action cannot be undone.')) {
      onDelete(item.id);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-[72vw] max-h-[72vh] gap-0 overflow-hidden rounded-none border-0 p-0">
        <div className="grid h-[72vh] grid-cols-1 lg:grid-cols-[1fr_360px]">
          <div className="relative flex items-center justify-center bg-muted/10 p-4">
            {renderPreview(item)}
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-4 top-4 h-8 w-8 rounded-none bg-background/20 p-0 text-white hover:bg-background/40"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex flex-col bg-muted/30">
            <div className="space-y-3 bg-muted/40 p-4">
              <div className="space-y-1 bg-muted/50 p-3">
                <DialogTitle className="text-base font-semibold">
                  {item.filename ?? item.prompt.slice(0, 48) || item.id}
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  {formatTimestamp(item.timestamp)}
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1 h-8 rounded-none text-xs"
                  onClick={() => onDownload(item.id)}
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Download
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1 h-8 rounded-none text-xs"
                  onClick={() => onStar(item.id)}
                >
                  <Star className={`mr-1.5 h-3.5 w-3.5 ${item.starred ? 'fill-current' : ''}`} />
                  {item.starred ? 'Starred' : 'Star'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1 h-8 rounded-none text-xs"
                  onClick={handleDelete}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </div>

            <ScrollArea className="flex-1 bg-muted/20">
              <div className="space-y-4 p-4">
                <section className="space-y-2 bg-muted/35 p-3">
                  <h3 className="bg-muted/30 p-2 text-sm font-medium">Prompt</h3>
                  <p className="rounded-none bg-muted/50 p-3 text-sm leading-relaxed">
                    {item.prompt || '—'}
                  </p>
                </section>

                <section className="space-y-2 bg-muted/35 p-3">
                  <h3 className="bg-muted/30 p-2 text-sm font-medium">Details</h3>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    <dt className="text-muted-foreground">Content type</dt>
                    <dd>{item.contentType}</dd>
                    <dt className="text-muted-foreground">Run</dt>
                    <dd>{item.runId}</dd>
                    <dt className="text-muted-foreground">Size</dt>
                    <dd>{formatBytes(item.sizeBytes)}</dd>
                  </dl>
                </section>

                <section className="space-y-2 bg-muted/35 p-3">
                  <h3 className="bg-muted/30 p-2 text-sm font-medium">Metadata</h3>
                  <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-none bg-muted/50 p-3 text-[11px] font-mono leading-relaxed">
                    {JSON.stringify(item.metadata ?? {}, null, 2)}
                  </pre>
                </section>
              </div>
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
