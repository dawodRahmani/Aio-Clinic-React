import { useTranslation } from 'react-i18next';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { LabOrderPatient, LabOrderStatus, LabServiceOption } from '../types';
import type { OrderFormLaboratory } from './order-form';
import { OrderForm } from './order-form';

interface OrderFormDialogProps {
    open: boolean;
    onClose: () => void;
    laboratory: OrderFormLaboratory;
    services: LabServiceOption[];
    patients: LabOrderPatient[];
    statuses: LabOrderStatus[];
    onPatientSearch?: (term: string) => void;
}

/** Large create-order dialog used from the orders index page. */
export function OrderFormDialog({
    open,
    onClose,
    laboratory,
    services,
    patients,
    statuses,
    onPatientSearch,
}: OrderFormDialogProps) {
    const { t } = useTranslation();

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {t('lab.createOrder')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('lab.createOrderDesc')}
                    </DialogDescription>
                </DialogHeader>

                <OrderForm
                    laboratory={laboratory}
                    services={services}
                    patients={patients}
                    statuses={statuses}
                    onPatientSearch={onPatientSearch}
                    onSuccess={onClose}
                    onCancel={onClose}
                />
            </DialogContent>
        </Dialog>
    );
}
