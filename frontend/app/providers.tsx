'use client';

import { Providers as AppProviders } from '@/components/providers';

export default function Providers({ children }: { children: React.ReactNode }) {
  return <AppProviders>{children}</AppProviders>;
}
