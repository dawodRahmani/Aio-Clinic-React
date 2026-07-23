import { usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    const { t } = useTranslation();
    const { logoUrl, clinicName } = usePage<{
        logoUrl?: string | null;
        clinicName?: string | null;
    }>().props;

    // Clinic name from Settings (shared globally); fall back to the app name.
    const name = clinicName || t('app.name');

    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg shadow-sm">
                {logoUrl ? (
                    <img
                        src={logoUrl}
                        alt={name}
                        className="size-8 object-cover"
                    />
                ) : (
                    <AppLogoIcon size="sm" className="size-8" />
                )}
            </div>
            <div className="ms-1 grid flex-1 text-start text-sm">
                <span className="mb-0.5 truncate leading-tight font-bold text-sidebar-foreground">
                    {name}
                </span>
            </div>
        </>
    );
}
