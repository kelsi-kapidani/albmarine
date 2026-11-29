import { Alert, Card, ConfigProvider, Descriptions, Flex, Spin } from 'antd';
import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { useGetCurrentUserQuery } from '../slices/authAPI';
import './portal-ui.css';

export const portalBlue = 'var(--albmarine-blue)';
export const portalBorder = { borderRadius: 5, borderColor: '#dce5ee' };
const inputBorders = { hoverBorderColor: portalBlue, activeBorderColor: portalBlue };
const focusColor = 'color-mix(in srgb, var(--albmarine-blue) 20%, transparent)';

export const portalFieldWidth = (maxWidth: number) => ({ width: '100%', maxWidth, minWidth: 0 });

export const portalTheme = {
    token: { borderRadius: 5, borderRadiusLG: 5, borderRadiusSM: 5, borderRadiusXS: 5 },
    components: {
        Button: { colorPrimary: portalBlue, colorPrimaryHover: portalBlue, colorPrimaryActive: portalBlue,
            defaultHoverColor: portalBlue, defaultHoverBorderColor: portalBlue, defaultActiveColor: portalBlue, defaultActiveBorderColor: portalBlue },
        Input: { ...inputBorders, activeShadow: '0 0 0 2px ' + focusColor },
        InputNumber: { ...inputBorders, activeShadow: '0 0 0 2px ' + focusColor },
        Select: { ...inputBorders, activeOutlineColor: focusColor },
        Radio: { colorPrimary: portalBlue, colorPrimaryHover: portalBlue, colorPrimaryActive: portalBlue },
        Checkbox: { colorPrimary: portalBlue, colorPrimaryHover: portalBlue, colorPrimaryActive: portalBlue },
        Spin: { colorPrimary: portalBlue },
    },
};

export function PortalTheme({ children }: { children: ReactNode }) {
    return <ConfigProvider theme={portalTheme}>{children}</ConfigProvider>;
}

export function portalError(error: unknown, fallback: string) {
    if (error && typeof error === 'object' && 'data' in error && error.data && typeof error.data === 'object' &&
        'message' in error.data && typeof error.data.message === 'string' && error.data.message.trim()) {
        return error.data.message;
    }
    return fallback;
}

export function PortalBackLink({ to = '/portal', label = 'Back to your profile' }: { to?: string; label?: string }) {
    return <Link className="portal-back-link" to={to}><ChevronLeft size={18} aria-hidden="true" /><span>{label}</span></Link>;
}

export function PortalPage({ title, description, back = '/portal', backLabel = 'Back to your profile', titleExtra, children }: {
    title: string; description?: string; back?: string; backLabel?: string; titleExtra?: ReactNode; children?: ReactNode;
}) {
    return (
        <PortalTheme>
            <main className="portal-page" style={{ boxSizing: 'border-box', maxWidth: 1040, minWidth: 0, margin: '0 auto',
                padding: 'clamp(12px, 2.5vw, 24px) clamp(14px, 3vw, 32px) clamp(24px, 5vw, 48px)', width: '100%' }}>
                <PortalBackLink to={back} label={backLabel} />
                <div className="portal-page-title-row">
                    <h1 style={{ color: portalBlue, fontSize: 'clamp(1.8rem, 4vw, 2.4rem)', lineHeight: 1.2, margin: 0 }}>{title}</h1>
                    {titleExtra && <div className="portal-page-title-extra">{titleExtra}</div>}
                </div>
                {!!description && <p style={{ margin: '0 0 16px', color: '#4e6074', fontSize: 16, lineHeight: 1.6 }}>{description}</p>}
                {children}
            </main>
        </PortalTheme>
    );
}

export function PortalViewer({ admin = false, children }: { admin?: boolean; children: (viewerId: number) => ReactNode }) {
    const session = useGetCurrentUserQuery();
    const user = session.data?.user;
    if (user && !session.isError && (!admin || user.role === 'admin')) return children(user.id);
    return (
        <PortalPage title={session.isFetching ? 'Checking your session' : 'Access unavailable'}>
            {session.isFetching ? <Spin aria-label="Checking your session" /> :
                <Alert showIcon type="warning" message={admin ? 'This screen is for administrators.' : 'Please sign in to continue.'} />}
        </PortalPage>
    );
}

export function usePortalId(): number | undefined {
    const { id } = useParams();
    const value = Number(id);
    return id && /^\d+$/.test(id) && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

export function portalResourceUrl(path: string): string {
    if (!/^\/(api\/v1\/documents\/\d+\/(content|preview)(?:#page=1&toolbar=0)?$|uploads\/[^?#]+$)/.test(path)) return '';
    return (import.meta.env.DEV ? import.meta.env.BASE_URL.replace(/\/$/, '') : '') + path;
}

export function PortalFacts({ heading, lead, items, children, extra }: {
    heading: string; lead?: ReactNode; items: { label: string; children: ReactNode }[]; children?: ReactNode; extra?: ReactNode;
}) {
    return (
        <Card className="portal-facts-card" style={portalBorder} title={heading} extra={extra}>
            <Flex wrap align="start" gap={22}>
                {lead}
                <div style={{ flex: '1 1 320px', minWidth: 0, overflowWrap: 'anywhere' }}>
                    <Descriptions column={{ xs: 1, sm: 2, md: 2, lg: 2, xl: 2, xxl: 2 }}
                        layout="vertical" items={items.map((item, index) => ({ ...item, key: index }))} />
                    {children}
                </div>
            </Flex>
        </Card>
    );
}
