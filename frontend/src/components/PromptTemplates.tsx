'use client';

import { useCallback, useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/hooks/use-toast';
import { fetchPromptSummaries, fetchPromptTemplate } from '@/lib/api';
import { promptTemplates as fallbackTemplates } from '@/data/promptTemplates';

interface PromptTemplatesProps {
  onSelect: (prompt: string) => void;
}

type TemplateSource = 'api' | 'fallback';

type DropdownTemplate = {
  id: string;
  label: string;
  description?: string;
  source: TemplateSource;
};

export const PromptTemplates = ({ onSelect }: PromptTemplatesProps) => {
  const { data: summaries, isLoading: loadingSummaries } = useQuery({
    queryKey: ['prompt-summaries'],
    queryFn: fetchPromptSummaries,
    refetchOnWindowFocus: false,
  });

  const templates = useMemo<DropdownTemplate[]>(() => {
    if (summaries && summaries.length > 0) {
      return summaries.map((summary) => ({
        id: summary.id ?? summary.name,
        label: summary.name.replace(/_/g, ' '),
        description: summary.description,
        source: 'api' as const,
      }));
    }
    return fallbackTemplates.map((template) => ({
      id: template.id,
      label: template.name,
      description: template.description,
      source: 'fallback' as const,
    }));
  }, [summaries]);

  const { mutateAsync: loadTemplate, isPending } = useMutation({
    mutationFn: async (template: DropdownTemplate) => {
      if (template.source === 'fallback') {
        const match = fallbackTemplates.find((item) => item.id === template.id);
        if (!match) {
          throw new Error('Template not found.');
        }
        return { prompt: match.prompt, description: match.description };
      }
      return fetchPromptTemplate(template.id);
    },
  });

  const handleSelect = useCallback(
    async (template: DropdownTemplate) => {
      try {
        const result = await loadTemplate(template);
        onSelect(result.prompt);
        toast({
          title: 'Template loaded',
          description: result.description ?? 'Prompt populated from template.',
        });
      } catch (error) {
        toast({
          title: 'Unable to load template',
          description:
            error instanceof Error ? error.message : 'An unexpected error occurred.',
          variant: 'destructive',
        });
      }
    },
    [loadTemplate, onSelect],
  );

  return (
    <Card className="shadow-sm rounded-none">
      <CardContent className="p-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-full justify-start rounded-none text-xs"
              disabled={loadingSummaries || isPending}
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {loadingSummaries ? 'Loading templates…' : 'Use Template'}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64 rounded-none">
            {templates.map((template) => (
              <DropdownMenuItem
                key={`${template.source}-${template.id}`}
                onClick={() => handleSelect(template)}
                className="cursor-pointer flex-col items-start gap-1 text-xs rounded-none"
              >
                <span className="font-medium">{template.label}</span>
                {template.description && (
                  <span className="text-[10px] text-muted-foreground">
                    {template.description}
                  </span>
                )}
              </DropdownMenuItem>
            ))}
            {templates.length === 0 && (
              <DropdownMenuItem disabled className="text-xs">
                No templates available
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </CardContent>
    </Card>
  );
};
