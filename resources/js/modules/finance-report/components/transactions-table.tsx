import type { ComponentType, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export interface TxColumn<T> {
    key: string;
    header: string;
    align?: 'start' | 'end';
    render: (row: T) => ReactNode;
}

interface Props<T> {
    title: string;
    icon: ComponentType<{ className?: string }>;
    iconColor: string;
    columns: TxColumn<T>[];
    rows: T[];
    /** Pre-formatted section total, shown at the end of the header. */
    total?: ReactNode;
}

/** Generic transactions card + scrollable table (patient / lab / expense). */
export function TransactionsTable<T>({
    title,
    icon: Icon,
    iconColor,
    columns,
    rows,
    total,
}: Props<T>) {
    const { t } = useTranslation();

    return (
        <div className="rounded-xl border bg-card shadow-sm">
            <div className="flex items-center gap-2 border-b px-5 py-4">
                <Icon className={`size-5 ${iconColor}`} />
                <h3 className="text-base font-semibold">{title}</h3>
                {total !== undefined && (
                    <span className="ms-auto text-sm font-bold">
                        {t('report.section_total')}:{' '}
                        <span className="text-foreground">{total}</span>
                    </span>
                )}
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b">
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    className={`px-3 py-2 text-xs font-medium tracking-wide text-muted-foreground uppercase ${
                                        col.align === 'end'
                                            ? 'text-end'
                                            : 'text-start'
                                    }`}
                                >
                                    {col.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={columns.length}
                                    className="py-6 text-center text-sm text-muted-foreground"
                                >
                                    {t('report.no_data')}
                                </td>
                            </tr>
                        ) : (
                            rows.map((row, i) => (
                                <tr
                                    key={i}
                                    className="border-b transition-colors last:border-0 hover:bg-muted/40"
                                >
                                    {columns.map((col) => (
                                        <td
                                            key={col.key}
                                            className={`px-3 py-2 ${
                                                col.align === 'end'
                                                    ? 'text-end'
                                                    : 'text-start'
                                            }`}
                                        >
                                            {col.render(row)}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
