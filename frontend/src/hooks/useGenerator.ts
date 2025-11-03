import { useCallback, useState } from 'react';

import { submitGeneration } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { GeneratedContent, GenerationFormState } from '@/types';

const DEFAULT_FORM_STATE: GenerationFormState = {
  prompt: '',
  contentType: 'image/png',
  quantity: 1,
  metadataText: '',
};

const parseMetadata = (raw: string): Record<string, unknown> | undefined => {
  if (!raw.trim()) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(raw);
    if (parsed === null) {
      throw new Error('Metadata cannot be null');
    }
    if (typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Metadata must be a JSON object.');
    }
    return parsed as Record<string, unknown>;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Metadata must be valid JSON.';
    throw new Error(message);
  }
};

export const useGenerator = () => {
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState<GenerationFormState>(DEFAULT_FORM_STATE);

  const updateForm = useCallback(
    (changes: Partial<GenerationFormState>) => {
      setForm((prev) => ({ ...prev, ...changes }));
    },
    [],
  );

  const reset = useCallback(() => {
    setForm(DEFAULT_FORM_STATE);
  }, []);

  const generate = useCallback(
    async (onSuccess: (items: GeneratedContent[]) => void) => {
      if (!form.prompt.trim()) {
        toast({
          title: 'Prompt required',
          description: 'Enter a description or instructions before generating.',
          variant: 'destructive',
        });
        return;
      }

      let metadata: Record<string, unknown> | undefined;
      try {
        metadata = parseMetadata(form.metadataText);
      } catch (error) {
        toast({
          title: 'Invalid metadata',
          description:
            error instanceof Error ? error.message : 'Metadata must be valid JSON.',
          variant: 'destructive',
        });
        return;
      }

      setGenerating(true);
      try {
        const items = await submitGeneration({
          prompt: form.prompt,
          content_type: form.contentType,
          quantity: form.quantity,
          metadata,
        });
        onSuccess(items);
        toast({
          title: 'Generation complete',
          description: `Created ${items.length} piece${
            items.length === 1 ? '' : 's'
          } of content.`,
        });
      } catch (error) {
        toast({
          title: 'Generation failed',
          description:
            error instanceof Error
              ? error.message
              : 'Unable to generate content right now.',
          variant: 'destructive',
        });
      } finally {
        setGenerating(false);
      }
    },
    [form],
  );

  return {
    generating,
    form,
    setPrompt: (prompt: string) => updateForm({ prompt }),
    setContentType: (contentType: string) => updateForm({ contentType }),
    setQuantity: (quantity: number) => updateForm({ quantity }),
    setMetadataText: (metadataText: string) => updateForm({ metadataText }),
    generate,
    reset,
  };
};
