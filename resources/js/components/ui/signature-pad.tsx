import { Eraser } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SignaturePadProps {
    /** Existing signature (base64 PNG data URL) to display. */
    value?: string | null;
    /** Fired with the drawn signature as a base64 PNG data URL, or null when cleared. */
    onChange?: (dataUrl: string | null) => void;
    /** Read-only: show the signature image without a drawable canvas. */
    readOnly?: boolean;
    className?: string;
    height?: number;
}

/**
 * Dependency-free signature capture. Draws with pointer events (mouse + touch,
 * tablet-friendly) onto a canvas and exports a base64 PNG data URL — fully
 * offline, no external library or CDN. When `readOnly` (a signed, immutable
 * case) it renders the stored signature image instead of a canvas.
 */
export function SignaturePad({
    value,
    onChange,
    readOnly = false,
    className,
    height = 160,
}: SignaturePadProps) {
    const { t } = useTranslation();
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const drawing = useRef(false);
    const last = useRef<{ x: number; y: number } | null>(null);
    const [hasInk, setHasInk] = useState<boolean>(!!value);

    // Size the canvas backing store to its rendered box (crisp on HiDPI) and
    // paint any existing signature. Re-runs when the stored value changes.
    const setupCanvas = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || readOnly) {
            return;
        }

        const ratio = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * ratio;
        canvas.height = rect.height * ratio;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }

        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#111827';

        if (value) {
            const img = new Image();
            img.onload = () =>
                ctx.drawImage(img, 0, 0, rect.width, rect.height);
            img.src = value;
        }
    }, [value, readOnly]);

    useEffect(() => {
        setupCanvas();
    }, [setupCanvas]);

    const pointFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();

        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (readOnly) {
            return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        drawing.current = true;
        last.current = pointFromEvent(e);
    };

    const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!drawing.current || readOnly) {
            return;
        }

        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx || !last.current) {
            return;
        }

        const point = pointFromEvent(e);
        ctx.beginPath();
        ctx.moveTo(last.current.x, last.current.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
        last.current = point;

        if (!hasInk) {
            setHasInk(true);
        }
    };

    const handleUp = () => {
        if (!drawing.current || readOnly) {
            return;
        }
        drawing.current = false;
        last.current = null;

        const canvas = canvasRef.current;
        if (canvas && onChange) {
            onChange(canvas.toDataURL('image/png'));
        }
    };

    const handleClear = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        setHasInk(false);
        onChange?.(null);
    };

    // Read-only: just show the saved image.
    if (readOnly) {
        return (
            <div
                className={cn(
                    'flex items-center justify-center rounded-lg border border-border/60 bg-white',
                    className,
                )}
                style={{ height }}
            >
                {value ? (
                    <img
                        src={value}
                        alt={t('ortho.signature')}
                        className="max-h-full max-w-full object-contain"
                    />
                ) : (
                    <span className="text-sm text-muted-foreground">
                        {t('ortho.no_signature')}
                    </span>
                )}
            </div>
        );
    }

    return (
        <div className={cn('space-y-2', className)}>
            <canvas
                ref={canvasRef}
                onPointerDown={handleDown}
                onPointerMove={handleMove}
                onPointerUp={handleUp}
                onPointerLeave={handleUp}
                style={{ height, touchAction: 'none' }}
                className="w-full cursor-crosshair rounded-lg border border-dashed border-border/70 bg-white"
            />
            <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                    {t('ortho.sign_here')}
                </span>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleClear}
                    disabled={!hasInk}
                >
                    <Eraser className="me-1.5 size-4" />
                    {t('common.clear')}
                </Button>
            </div>
        </div>
    );
}

export default SignaturePad;
