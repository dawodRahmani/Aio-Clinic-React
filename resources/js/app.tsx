import { createInertiaApp, router } from '@inertiajs/react';
import { configureEcho } from '@laravel/echo-react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppDirectionProvider } from '@/components/direction-provider';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import '../css/app.css';
import { initializeTheme } from '@/hooks/use-appearance';
import i18n from '@/i18n';

configureEcho({
    broadcaster: 'pusher',
    key: import.meta.env.VITE_PUSHER_APP_KEY,
    cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER,
    forceTLS: true,
});

const appName = i18n.t('app.name');

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(
            `./pages/${name}.tsx`,
            import.meta.glob('./pages/**/*.tsx'),
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(
            <StrictMode>
                <AppDirectionProvider>
                    <TooltipProvider delayDuration={0}>
                        <App {...props} />
                        <Toaster />
                    </TooltipProvider>
                </AppDirectionProvider>
            </StrictMode>,
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// Self-heal a stuck interaction lock: a Radix dialog that unmounts mid-close can
// leave `pointer-events: none` on <body>, making the whole app unclickable — and
// because Inertia is a SPA, that lock survives page navigation. On every
// navigation, if no dialog is actually open, clear the leftover lock.
router.on('navigate', () => {
    if (document.body.style.pointerEvents !== 'none') {
        return;
    }

    const dialogOpen = document.querySelector(
        '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
    );

    if (!dialogOpen) {
        document.body.style.pointerEvents = '';
    }
});

// This will set light / dark mode on load...
initializeTheme();
