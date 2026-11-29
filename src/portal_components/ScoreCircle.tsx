import { Progress } from 'antd';
import { Clock6 } from 'lucide-react';

const scoreFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const passingScore = 60;

export function ScoreCircle({ score, size = 88 }: { score: number | null; size?: number }) {
    const graded = score !== null && Number.isFinite(score);
    const label = graded ? scoreFormat.format(score) + '%' : 'Pending review';
    const percent = graded ? Math.min(100, Math.max(0, score)) : 0;
    const passed = graded && score >= passingScore;
    const color = graded ? (passed ? '#186646' : '#a32934') : 'var(--albmarine-pending-ink)';

    return (
        <span role="img" aria-label={graded ? 'Score: ' + label + (passed ? ', passing' : ', below passing') : 'Score pending review'}
            title={graded ? (passed ? 'Passing score' : 'Below the 60% passing score') : label}
            style={{ display: 'inline-flex', flexShrink: 0 }}>
            <Progress type="circle" percent={percent} size={size} strokeColor={color}
                trailColor={graded ? '#e5edf5' : 'var(--albmarine-pending-border)'} status="normal"
                format={() => graded ? <span style={{
                    color, fontWeight: 700, fontSize: size < 80 ? 15 : 20,
                    fontVariantNumeric: 'tabular-nums',
                }}>{label}</span> : <Clock6 size={size < 80 ? 27 : 34} color={color} aria-hidden="true" style={{ display: 'block', margin: 'auto' }} />} />
        </span>
    );
}
