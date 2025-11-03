'use client';

import { Search, Star, RotateCcw, RefreshCw } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Gallery } from '@/components/Gallery';
import { PromptTemplates } from '@/components/PromptTemplates';
import { ConfigPanel } from '@/components/ConfigPanel';
import { useGallery } from '@/hooks/useGallery';
import { useGenerator } from '@/hooks/useGenerator';

export default function HomePage() {
  const {
    items,
    loading,
    filters,
    setFilters,
    totalCount,
    toggleStar,
    deleteItem,
    downloadItem,
    addItems,
    refresh,
  } = useGallery();

  const generator = useGenerator();

  const handleGenerate = () => {
    generator.generate((newItems) => {
      addItems(newItems);
    });
  };

  const handleTemplateSelect = (prompt: string) => {
    generator.setPrompt(prompt);
  };

  return (
    <div className="min-h-screen bg-background p-3">
      <div className="mx-auto max-w-[1920px]">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_400px]">
          <div className="space-y-2">
            <div className="mb-3 flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search generated content..."
                  className="h-9 rounded-none pl-8 text-sm"
                  value={filters.search}
                  onChange={(event) =>
                    setFilters({ ...filters, search: event.target.value, page: 1 })
                  }
                />
              </div>
              <ToggleGroup
                type="single"
                value={filters.filter}
                onValueChange={(value) =>
                  value && setFilters({ ...filters, filter: value as 'all' | 'starred', page: 1 })
                }
                className="bg-muted p-0.5"
              >
                <ToggleGroupItem
                  value="all"
                  className="h-8 rounded-none px-4 text-sm data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                  All
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="starred"
                  className="h-8 rounded-none px-4 text-sm data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                  <Star className="mr-1.5 h-3.5 w-3.5" />
                  Starred
                </ToggleGroupItem>
              </ToggleGroup>
              <Button
                variant="outline"
                size="sm"
                className="h-9 rounded-none px-4 text-sm"
                onClick={generator.reset}
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Reset Form
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9 rounded-none px-4 text-sm"
                onClick={refresh}
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Refresh Gallery
              </Button>
            </div>

            <Gallery
              items={items}
              loading={loading}
              currentPage={filters.page}
              totalCount={totalCount}
              pageSize={filters.pageSize}
              onPageChange={(page) => setFilters({ ...filters, page })}
              onStar={toggleStar}
              onDownload={downloadItem}
              onDelete={deleteItem}
            />
          </div>

          <div className="space-y-3">
            <PromptTemplates onSelect={handleTemplateSelect} />
            <ConfigPanel
              prompt={generator.form.prompt}
              contentType={generator.form.contentType}
              quantity={generator.form.quantity}
              metadataText={generator.form.metadataText}
              generating={generator.generating}
              onPromptChange={generator.setPrompt}
              onContentTypeChange={generator.setContentType}
              onQuantityChange={generator.setQuantity}
              onMetadataChange={generator.setMetadataText}
              onGenerate={handleGenerate}
              canGenerate={Boolean(generator.form.prompt.trim())}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
