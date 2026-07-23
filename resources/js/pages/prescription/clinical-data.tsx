import { Head, usePage } from '@inertiajs/react';
import { Stethoscope } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AppLayout from '@/layouts/app-layout';
import { ClinicalTermPanel } from '@/modules/prescriptions/components/catalogs/clinical-term-panel';
import type { ClinicalTerm } from '@/modules/prescriptions/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    terms: {
        symptom: ClinicalTerm[];
        lab_finding: ClinicalTerm[];
        diagnosis: ClinicalTerm[];
    };
    categories: string[];
}

/** i18n sub-keys under clinical_data.* for each backend category. */
const CATEGORY_LABEL_KEYS: Record<string, string> = {
    symptom: 'symptoms',
    lab_finding: 'labFindings',
    diagnosis: 'diagnoses',
};

export default function ClinicalDataIndex() {
    const { t } = useTranslation();
    const { terms, categories } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        {
            title: t('clinical_data.title'),
            href: '/prescription/clinical-data',
        },
    ];

    const [activeTab, setActiveTab] = useState(categories[0] ?? 'symptom');

    const termsFor = (category: string): ClinicalTerm[] =>
        terms[category as keyof Props['terms']] ?? [];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('clinical_data.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                        <Stethoscope className="size-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">
                            {t('clinical_data.title')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t('clinical_data.subtitle')}
                        </p>
                    </div>
                </div>

                {/* Category tabs */}
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="w-full sm:w-auto">
                        {categories.map((category) => (
                            <TabsTrigger key={category} value={category}>
                                {t(
                                    `clinical_data.${
                                        CATEGORY_LABEL_KEYS[category] ??
                                        category
                                    }`,
                                )}
                                <span className="ms-1 rounded-full bg-muted-foreground/10 px-1.5 text-xs text-muted-foreground">
                                    {termsFor(category).length}
                                </span>
                            </TabsTrigger>
                        ))}
                    </TabsList>

                    {categories.map((category) => (
                        <TabsContent
                            key={category}
                            value={category}
                            className="mt-4"
                        >
                            <ClinicalTermPanel
                                category={category}
                                terms={termsFor(category)}
                            />
                        </TabsContent>
                    ))}
                </Tabs>
            </div>
        </AppLayout>
    );
}
