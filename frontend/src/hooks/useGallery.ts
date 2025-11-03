import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchGallery,
  downloadAsset,
  toggleStarEntry,
  deleteGalleryEntry,
} from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { GeneratedContent, GalleryFilters } from '@/types';

const initialFilters: GalleryFilters = {
  search: '',
  filter: 'all',
  page: 1,
  pageSize: 12,
};

export const useGallery = () => {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<GalleryFilters>(initialFilters);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['gallery', filters.search, filters.filter, filters.page, filters.pageSize],
    queryFn: () =>
      fetchGallery({
        page: filters.page,
        perPage: filters.pageSize,
        filter: filters.filter,
        search: filters.search,
      }),
    keepPreviousData: true,
    refetchOnWindowFocus: false,
  });

  const items = data?.items ?? [];
  const totalCount = data?.total ?? 0;

  const starMutation = useMutation({
    mutationFn: ({ runId, nextStarred }: { runId: string; nextStarred: boolean }) =>
      toggleStarEntry(runId, nextStarred),
    onSuccess: (_, { nextStarred }) => {
      toast({
        title: nextStarred ? 'Starred' : 'Unstarred',
        description: nextStarred
          ? 'Entry added to favourites.'
          : 'Entry removed from favourites.',
      });
      void queryClient.invalidateQueries({ queryKey: ['gallery'] });
    },
    onError: (error) => {
      toast({
        title: 'Unable to update star',
        description:
          error instanceof Error ? error.message : 'Unexpected error updating star state.',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ runId }: { runId: string }) => deleteGalleryEntry(runId),
    onSuccess: () => {
      setFilters((prev) => ({ ...prev, page: 1 }));
      toast({ title: 'Deleted', description: 'Entry moved to archive.' });
      void queryClient.invalidateQueries({ queryKey: ['gallery'] });
    },
    onError: (error) => {
      toast({
        title: 'Unable to delete entry',
        description:
          error instanceof Error ? error.message : 'Unexpected error deleting entry.',
        variant: 'destructive',
      });
    },
  });

  const addItems = useCallback(
    (newItems: GeneratedContent[]) => {
      if (!newItems.length) return;
      setFilters((prev) => ({ ...prev, page: 1 }));
      void queryClient.invalidateQueries({ queryKey: ['gallery'] });
    },
    [queryClient],
  );

  const downloadItem = useCallback(
    (id: string) => {
      const target = items.find((item) => item.id === id);
      if (!target) {
        toast({
          title: 'Download unavailable',
          description: 'Unable to locate the requested item.',
          variant: 'destructive',
        });
        return;
      }

      const fallbackExtension = (() => {
        const [, subtype] = target.contentType.split('/');
        if (!subtype) return 'bin';
        const cleaned = subtype.split('+')[0];
        return cleaned.replace(/[^a-z0-9]/gi, '') || 'bin';
      })();
      const filename = target.filename ?? `${id}.${fallbackExtension}`;

      try {
        downloadAsset(target.fileUrl, filename);
        toast({ title: 'Download started', description: 'Your download is on the way.' });
      } catch (error) {
        toast({
          title: 'Download failed',
          description:
            error instanceof Error ? error.message : 'Unable to download content right now.',
          variant: 'destructive',
        });
      }
    },
    [items],
  );

  const toggleStar = useCallback(
    (id: string) => {
      const target = items.find((item) => item.id === id);
      if (!target) {
        toast({
          title: 'Unable to star entry',
          description: 'Could not identify the selected gallery item.',
          variant: 'destructive',
        });
        return;
      }
      starMutation.mutate({ runId: target.runId, nextStarred: !target.starred });
    },
    [items, starMutation],
  );

  const deleteItem = useCallback(
    (id: string) => {
      const target = items.find((item) => item.id === id);
      if (!target) {
        toast({
          title: 'Unable to delete entry',
          description: 'Could not identify the selected gallery item.',
          variant: 'destructive',
        });
        return;
      }
      deleteMutation.mutate({ runId: target.runId });
    },
    [items, deleteMutation],
  );

  const refresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  return {
    items,
    loading: isLoading || isFetching || starMutation.isPending || deleteMutation.isPending,
    filters,
    setFilters,
    totalCount,
    toggleStar,
    deleteItem,
    downloadItem,
    addItems,
    refresh,
  };
};
