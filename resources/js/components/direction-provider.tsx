import { Direction as RadixDirection } from 'radix-ui';
import type { PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import { directionForLanguage } from '@/lib/direction';

/**
 * Feeds the active UI language's direction (RTL for Dari/Pashto, LTR for
 * English) to every Radix primitive underneath — so Tabs, dropdowns, etc.
 * lay out and keyboard-navigate in the correct direction. Re-renders on
 * language change because it reads `i18n.language` via `useTranslation`.
 */
export function AppDirectionProvider({ children }: PropsWithChildren) {
    const { i18n } = useTranslation();
    const dir = directionForLanguage(i18n.language);

    return (
        <RadixDirection.DirectionProvider dir={dir}>
            {children}
        </RadixDirection.DirectionProvider>
    );
}
