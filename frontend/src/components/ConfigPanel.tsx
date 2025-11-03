import { useMemo } from 'react';
import { Loader2, Wand2 } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';

interface ConfigPanelProps {
  prompt: string;
  contentType: string;
  quantity: number;
  metadataText: string;
  generating: boolean;
  onPromptChange: (value: string) => void;
  onContentTypeChange: (value: string) => void;
  onQuantityChange: (value: number) => void;
  onMetadataChange: (value: string) => void;
  onGenerate: () => void;
  canGenerate: boolean;
}

const DEFAULT_CONTENT_TYPES = [
  { value: 'image/png', label: 'Image (PNG)' },
  { value: 'audio/wav', label: 'Audio (WAV)' },
  { value: 'text/plain', label: 'Text (Plain)' },
  { value: 'application/json', label: 'Structured Data (JSON)' },
];

export const ConfigPanel = ({
  prompt,
  contentType,
  quantity,
  metadataText,
  generating,
  onPromptChange,
  onContentTypeChange,
  onQuantityChange,
  onMetadataChange,
  onGenerate,
  canGenerate,
}: ConfigPanelProps) => {
  const contentTypes = useMemo(() => DEFAULT_CONTENT_TYPES, []);

  return (
    <Card className="shadow-sm rounded-none">
      <CardContent className="space-y-3.5 px-3 pb-3 pt-3">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Prompt</label>
          <Textarea
            value={prompt}
            onChange={(event) => onPromptChange(event.target.value)}
            placeholder="Describe the content you want to generate..."
            maxLength={1500}
            className="min-h-[156px] resize-none text-sm rounded-none"
          />
          <p className="text-[10px] text-muted-foreground">
            Offer clear instructions. For structured results, mention desired format and fields.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Content Type</label>
            <select
              value={contentType}
              onChange={(event) => onContentTypeChange(event.target.value)}
              className="h-9 w-full border bg-background px-2 text-sm outline-none focus:ring-1 focus:ring-primary rounded-none"
            >
              {contentTypes.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Quantity</label>
            <Input
              type="number"
              min={1}
              max={10}
              value={quantity}
              onChange={(event) => onQuantityChange(Math.min(10, Math.max(1, Number(event.target.value) || 1)))}
              className="h-9 text-sm rounded-none"
            />
            <Slider
              value={[quantity]}
              onValueChange={([value]) => onQuantityChange(value ?? 1)}
              min={1}
              max={10}
              step={1}
              className="w-full"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Metadata (optional)</label>
          <Textarea
            value={metadataText}
            onChange={(event) => onMetadataChange(event.target.value)}
            placeholder='Paste JSON here, e.g. {"audience":"designers"}'
            className="min-h-[120px] text-xs font-mono rounded-none"
          />
          <p className="text-[10px] text-muted-foreground">
            Metadata is passed directly to your backend and stored with each generated item.
          </p>
        </div>

        <Button
          onClick={onGenerate}
          disabled={!canGenerate || generating}
          className="w-full h-9 text-sm font-medium rounded-none"
        >
          {generating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Wand2 className="mr-2 h-4 w-4" />
              Generate Content
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};
