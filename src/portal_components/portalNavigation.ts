import { Award, ChartColumn, CircleHelp, ClipboardCheck, ClipboardList, FileText, Users } from 'lucide-react';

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
    { path: '/portal/certificates', label: 'Your Certificates', Icon: Award },
];

export function getPortalShortcuts(role: string | undefined) {
    return role === 'admin' ? adminShortcuts : role === 'student' ? studentShortcuts : [];
}
