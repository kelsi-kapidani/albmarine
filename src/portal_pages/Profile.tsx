import { Alert, Button, Card, Flex, Form, Grid, Input, Modal, Spin, Tag } from 'antd';
import { ChartColumn, CircleHelp, ClipboardCheck, ClipboardList, FileText, LockKeyhole, PencilLine, UserRound, Users } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { PortalTheme, portalBlue, portalFieldWidth } from '../portal_components/PortalPage';
import { useGetCurrentUserQuery } from '../slices/authAPI';
import { useChangeMyPasswordMutation, useUpdateMyProfileMutation, type ProfileChanges } from '../slices/profileAPI';

type ProfileValues = { firstName: string; lastName: string; phoneNumber?: string };
type PasswordValues = { oldPassword: string; newPassword: string; confirmPassword: string };

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const roleLabels: Record<string, string> = { admin: 'Administrator', student: 'Student', client: 'Client', supervisor: 'Supervisor' };
const statusLabels: Record<string, string> = { active: 'Active', pending: 'Pending', suspended: 'Suspended', archived: 'Archived' };

const brandBlue = portalBlue;
const radius = 5;
const divider = '1px solid #dce5ee';

const styles = {
    page: { boxSizing: 'border-box', width: '100%', maxWidth: 1200, minWidth: 0, margin: '0 auto',
        padding: 'clamp(12px, 2.5vw, 24px) clamp(16px, 4vw, 36px) 48px', color: '#182636' },
    title: { margin: 0, color: brandBlue, fontSize: 'clamp(2rem, 4vw, 2.75rem)', fontWeight: 750, lineHeight: 1.2 },
    heading: { margin: 0, color: brandBlue, fontSize: '1.375rem', fontWeight: 700, lineHeight: 1.2 },
    muted: { margin: '8px 0 0', color: '#4e6074', fontSize: '1rem', lineHeight: 1.55 },
    card: { border: divider, borderRadius: radius, boxShadow: '0 8px 24px rgb(19 42 68 / 6%)' },
    avatar: { display: 'grid', placeItems: 'center', width: 102, height: 102, borderRadius: '50%', background: '#e8edf2', color: '#667687' },
    name: { margin: 0, color: '#182636', fontSize: '1.125rem', fontWeight: 700 },
    role: { margin: 0, padding: '3px 11px', border: 0, borderRadius: radius, background: brandBlue, color: '#fff', fontSize: '0.875rem' },
    label: { color: '#4e6074', fontSize: '0.875rem', fontWeight: 550 },
    value: { margin: '4px 0 0', color: '#182636', fontSize: '1rem', fontWeight: 550, overflowWrap: 'anywhere' },
    alert: { marginBottom: 16, borderRadius: radius },
    shortcuts: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 152px), 1fr))', gap: 14, marginTop: 18 },
    shortcut: {
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
        minHeight: 112, padding: '16px 12px', borderRadius: radius, background: brandBlue, color: '#fff',
        textAlign: 'center', textDecoration: 'none', fontSize: '1rem', fontWeight: 650, lineHeight: 1.4,
    },
} satisfies Record<string, CSSProperties>;

const adminShortcuts = [
    { path: '/portal/admin/users', label: 'Manage Users', Icon: Users },
    { path: '/portal/admin/questions', label: 'Manage Questions', Icon: CircleHelp },
    { path: '/portal/admin/tests', label: 'Manage Tests', Icon: ClipboardList },
    { path: '/portal/admin/documents', label: 'Manage Documents', Icon: FileText },
    { path: '/portal/admin/results', label: 'Manage Results', Icon: ChartColumn },
];

const studentShortcuts = [
    { path: '/portal/tests', label: 'Take a Test', Icon: ClipboardCheck },
    { path: '/portal/results', label: 'Your Results', Icon: ChartColumn },
    { path: '/portal/documents', label: 'Your Documents', Icon: FileText },
];

export function PortalShortcutLinks({ role, menu = false, onNavigate }: { role?: string; menu?: boolean; onNavigate?: () => void }) {
    const shortcuts = role === 'admin' ? adminShortcuts : role === 'student' ? studentShortcuts : [];
    return <>{shortcuts.map(({ path, label, Icon }) => (
        <Link key={path} to={path} onClick={onNavigate} className={menu ? undefined : 'portal-shortcut'}
            style={menu ? undefined : styles.shortcut}>
            <Icon size={menu ? 17 : 30} strokeWidth={1.8} aria-hidden="true" />
            <span>{label}</span>
        </Link>
    ))}</>;
}

function getApiErrorMessage(error: unknown, fallback: string): string {
    const data = typeof error === 'object' && error !== null && 'data' in error ? error.data : undefined;

    if (typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string' && data.message.trim()) {
        return data.message;
    }

    return fallback;
}

function AccountField({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <dt style={styles.label}>{label}</dt>
            <dd style={styles.value}>{children}</dd>
        </div>
    );
}

function ChangePasswordDialog({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
    const [form] = Form.useForm<PasswordValues>();
    const [changePassword, { isLoading, error, reset }] = useChangeMyPasswordMutation();

    function close() {
        form.resetFields();
        reset();
        onClose();
    }

    async function submit({ oldPassword, newPassword }: PasswordValues) {
        if (isLoading) return;
        try {
            await changePassword({ oldPassword, newPassword }).unwrap();
        } catch {
            return;
        }
        close();
        onSaved();
    }

    return (
        <Modal
            title="Change password"
            className="portal-dialog"
            open={open}
            centered
            width={460}
            footer={null}
            maskClosable={false}
            closable={!isLoading}
            keyboard={!isLoading}
            onCancel={() => { if (!isLoading) close(); }}
        >
            <p style={{ ...styles.muted, marginBottom: 16, textAlign: 'center' }}>Enter your current password and choose a new one.</p>

            {error && <Alert style={styles.alert} type="error" showIcon
                message={getApiErrorMessage(error, 'Couldn’t change your password. Please try again.')} />}

            <Form<PasswordValues> form={form} layout="vertical" onFinish={submit} requiredMark={false} preserve={false} disabled={isLoading}>
                <Form.Item label="Current password" name="oldPassword" rules={[{ required: true, message: 'Enter your current password.' }]}>
                    <Input.Password autoComplete="current-password" maxLength={128} style={portalFieldWidth(310)} />
                </Form.Item>

                <Form.Item
                    label="New password"
                    name="newPassword"
                    dependencies={['oldPassword']}
                    extra="At least 8 characters, including an uppercase letter, a number, and a special character."
                    rules={[
                        { required: true, message: 'Enter a new password.' },
                        { min: 8, max: 128, message: 'Use between 8 and 128 characters.' },
                        { pattern: /\p{Lu}/u, message: 'Include an uppercase letter.' },
                        { pattern: /\p{N}/u, message: 'Include a number.' },
                        { pattern: /[^\p{L}\p{N}\s]/u, message: 'Include a special character.' },
                        ({ getFieldValue }) => ({
                            validator: (_, value: string | undefined) =>
                                value && value === getFieldValue('oldPassword')
                                    ? Promise.reject(new Error('Choose a password different from your current password.'))
                                    : Promise.resolve(),
                        }),
                    ]}
                >
                    <Input.Password autoComplete="new-password" maxLength={128} style={portalFieldWidth(310)} />
                </Form.Item>

                <Form.Item
                    label="Confirm new password"
                    name="confirmPassword"
                    dependencies={['newPassword']}
                    rules={[
                        { required: true, message: 'Enter your new password again.' },
                        ({ getFieldValue }) => ({
                            validator: (_, value: string | undefined) =>
                                value && value !== getFieldValue('newPassword')
                                    ? Promise.reject(new Error('The new passwords don’t match.'))
                                    : Promise.resolve(),
                        }),
                    ]}
                >
                    <Input.Password autoComplete="new-password" maxLength={128} style={portalFieldWidth(310)} />
                </Form.Item>

                <Flex wrap gap={8} justify="center">
                    <Button onClick={close} disabled={isLoading}>Cancel</Button>
                    <Button type="primary" htmlType="submit" loading={isLoading}>Update password</Button>
                </Flex>
            </Form>
        </Modal>
    );
}

export function Profile() {
    const session = useGetCurrentUserQuery();
    const user = session.data?.user;
    const screens = Grid.useBreakpoint();
    const [editing, setEditing] = useState(false);
    const [passwordOpen, setPasswordOpen] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);
    const [updateProfile, { isLoading: savingProfile, error: profileError, reset: resetProfile }] = useUpdateMyProfileMutation();

    if (!user) {
        return (
            <PortalTheme>
                <Flex align="center" justify="center" style={{ ...styles.page, minHeight: '45vh' }}>
                    {session.isFetching ? <Spin size="large" /> :
                        <Alert type="error" showIcon message={getApiErrorMessage(session.error, 'Couldn’t load your profile.')} />}
                </Flex>
            </PortalTheme>
        );
    }

    const currentUser = user;
    const isAdmin = user.role === 'admin';
    const showShortcuts = isAdmin || user.role === 'student';
    const sideBySide = screens.sm === true;
    const fieldsGrid: CSSProperties = {
        display: 'grid', gap: '16px 24px', margin: 0,
        gridTemplateColumns: sideBySide ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)',
    };

    async function saveProfile({ firstName, lastName, phoneNumber }: ProfileValues) {
        if (savingProfile) return;
        const changes: ProfileChanges = { firstName: firstName.trim(), lastName: lastName.trim(), phoneNumber: phoneNumber?.trim() || null };

        if (changes.firstName === currentUser.firstName && changes.lastName === currentUser.lastName && changes.phoneNumber === currentUser.phoneNumber) {
            setEditing(false);
            return;
        }

        try {
            await updateProfile({ userId: currentUser.id, changes }).unwrap();
        } catch {
            return;
        }
        setEditing(false);
        setNotice('Profile updated.');
    }

    return (
        <PortalTheme>
            <section className="portal-profile" style={styles.page} aria-labelledby="portal-profile-title">
                <header style={{ marginBottom: 24 }}>
                    <h1 id="portal-profile-title" style={styles.title}>Your profile</h1>
                    <p style={styles.muted}>Manage your account and access your training tools.</p>
                </header>

                {notice && <Alert style={styles.alert} type="success" showIcon message={notice} closable onClose={() => setNotice(null)} />}

                <Card style={styles.card}>
                    <div style={{
                        display: 'grid', gap: 'clamp(20px, 4vw, 40px)',
                        gridTemplateColumns: sideBySide ? 'minmax(150px, 190px) minmax(0, 1fr)' : 'minmax(0, 1fr)',
                    }}>
                        <Flex vertical align="center" justify="center" gap={12} style={{
                            textAlign: 'center', overflowWrap: 'anywhere',
                            ...(sideBySide ? { borderRight: divider, padding: '12px 10px 12px 0' } : { borderBottom: divider, paddingBottom: 20 }),
                        }}>
                            <div style={styles.avatar} aria-hidden="true"><UserRound size={54} strokeWidth={1.5} /></div>
                            <p style={styles.name}>{user.firstName} {user.lastName}</p>
                            <Tag style={styles.role}>{roleLabels[user.role] ?? user.role}</Tag>
                        </Flex>

                        <div>
                            <Flex wrap align="center" justify="space-between" gap={12} style={{ marginBottom: 20 }}>
                                <h2 style={styles.heading}>Account details</h2>
                                <Flex wrap gap={8}>
                                    {!editing && (
                                        <Button type="primary" icon={<PencilLine size={16} aria-hidden="true" />}
                                            onClick={() => { resetProfile(); setNotice(null); setEditing(true); }}>
                                            Edit profile
                                        </Button>
                                    )}
                                    <Button type="primary" icon={<LockKeyhole size={16} aria-hidden="true" />}
                                        disabled={savingProfile} onClick={() => { setNotice(null); setPasswordOpen(true); }}>
                                        Change password
                                    </Button>
                                </Flex>
                            </Flex>

                            {editing ? (
                                <Form<ProfileValues>
                                    layout="vertical"
                                    initialValues={{ firstName: user.firstName, lastName: user.lastName, phoneNumber: user.phoneNumber ?? '' }}
                                    onFinish={saveProfile}
                                    requiredMark={false}
                                    disabled={savingProfile}
                                >
                                    {profileError && <Alert style={styles.alert} type="error" showIcon
                                        message={getApiErrorMessage(profileError, 'Couldn’t save your profile. Please try again.')} />}

                                    <div style={fieldsGrid}>
                                        <Form.Item label="First name" name="firstName" style={{ marginBottom: 0 }}
                                            rules={[{ required: true, whitespace: true, max: 100, message: 'Enter a first name of up to 100 characters.' }]}>
                                            <Input autoComplete="given-name" style={portalFieldWidth(280)} />
                                        </Form.Item>
                                        <Form.Item label="Last name" name="lastName" style={{ marginBottom: 0 }}
                                            rules={[{ required: true, whitespace: true, max: 100, message: 'Enter a last name of up to 100 characters.' }]}>
                                            <Input autoComplete="family-name" style={portalFieldWidth(280)} />
                                        </Form.Item>
                                        <Form.Item label="Phone number" name="phoneNumber" style={{ marginBottom: 0 }} rules={[{
                                            validator: (_, value: string | undefined) => {
                                                const number = value?.trim() ?? '';
                                                return !number || (number.length >= 5 && number.length <= 20)
                                                    ? Promise.resolve()
                                                    : Promise.reject(new Error('Use 5–20 characters or leave this field empty.'));
                                            },
                                        }]}>
                                            <Input type="tel" autoComplete="tel" placeholder="Optional" style={portalFieldWidth(220)} />
                                        </Form.Item>
                                    </div>
                                    <Flex wrap gap={8} style={{ marginTop: 16 }}>
                                        <Button disabled={savingProfile} onClick={() => { resetProfile(); setEditing(false); }}>Cancel</Button>
                                        <Button type="primary" htmlType="submit" loading={savingProfile}>Save changes</Button>
                                    </Flex>
                                </Form>
                            ) : (
                                <dl style={fieldsGrid}>
                                    <AccountField label="First name">{user.firstName}</AccountField>
                                    <AccountField label="Last name">{user.lastName}</AccountField>
                                    <AccountField label="Phone number">{user.phoneNumber || 'Not provided'}</AccountField>
                                </dl>
                            )}

                            <dl style={{ ...fieldsGrid, marginTop: 18 }}>
                                <AccountField label="Email">{user.email}</AccountField>
                                <AccountField label="Account status">{statusLabels[user.status] ?? user.status}</AccountField>
                                <AccountField label="Member since">
                                    <time dateTime={user.createdAt}>{dateFormat.format(new Date(user.createdAt))}</time>
                                </AccountField>
                            </dl>
                        </div>
                    </div>
                </Card>

                {showShortcuts && (
                    <section aria-labelledby="portal-shortcuts-title" style={{ marginTop: 28, paddingTop: 26, borderTop: divider }}>
                        <h2 id="portal-shortcuts-title" style={styles.heading}>{isAdmin ? 'Administration' : 'Your learning'}</h2>
                        <p style={styles.muted}>{isAdmin ? 'Choose an area to manage.' : 'Take a test or find your results and documents.'}</p>
                        <div style={styles.shortcuts}>
                            <PortalShortcutLinks role={user.role} />
                        </div>
                    </section>
                )}

                <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} onSaved={() => setNotice('Password updated.')} />
            </section>
        </PortalTheme>
    );
}
