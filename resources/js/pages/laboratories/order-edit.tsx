import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, ClipboardList } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { OrderForm } from '@/modules/labs/components/order-form';
import { OrderStatusBadge } from '@/modules/labs/components/order-status-badge';
import type {
    LabOrder,
    LabOrderItem,
    LabOrderPatient,
    LabOrderStatus,
    LabServiceOption,
} from '@/modules/labs/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    laboratory: {
        id: number;
        name: string;
        discount_percentage: number;
        payment_terms: number;
        is_active: boolean;
    };
    order: LabOrder & { items: LabOrderItem[] };
    patients: LabOrderPatient[];
    services: LabServiceOption[];
    statuses: LabOrderStatus[];
}

export default function LabOrderEditPage() {
    const { t } = useTranslation();
    const { laboratory, order, patients, services, statuses } =
        usePage<Props>().props;

    const ordersPath = `/laboratories/${laboratory.id}/orders`;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('lab.laboratories'), href: '/laboratories' },
        { title: laboratory.name, href: ordersPath },
        {
            title: order.order_number,
            href: `${ordersPath}/${order.id}/edit`,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${t('lab.editOrder')} — ${order.order_number}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md">
                            <ClipboardList className="size-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold">
                                    {t('lab.editOrder')}
                                </h1>
                                <OrderStatusBadge status={order.status} />
                            </div>
                            <p
                                className="text-sm text-muted-foreground"
                                dir="ltr"
                            >
                                {order.order_number}
                            </p>
                        </div>
                    </div>

                    <Button variant="outline" asChild>
                        <Link href={ordersPath}>
                            <ArrowRight className="me-2 size-4 ltr:rotate-180" />
                            {t('common.back')}
                        </Link>
                    </Button>
                </div>

                {/* Form */}
                <div className="mx-auto w-full max-w-3xl">
                    <OrderForm
                        laboratory={laboratory}
                        services={services}
                        patients={patients}
                        statuses={statuses}
                        order={order}
                        onCancel={() => router.visit(ordersPath)}
                    />
                </div>
            </div>
        </AppLayout>
    );
}
