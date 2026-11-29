import { useState } from 'react';
import { collectionData, AdminCell, AdminStatus, AdminTable, formatAdminDate, type AdminFields, type AdminQueryMap, type AdminTableDataProps } from '../../portal_components/PortalCollection';
import { UserEditor } from '../../portal_components/AdminEditors';
import { useDeleteUsersMutation, useListUsersCardsInfiniteQuery, useListUsersQuery, type UserResponse } from '../../slices/userAPI';

const fullName = (user: UserResponse) => user.firstName + ' ' + user.lastName;
const roles = [
    { value: 'admin', label: 'Administrator' }, { value: 'student', label: 'Student' },
    { value: 'client', label: 'Client' }, { value: 'supervisor', label: 'Supervisor' },
];

const fields = {
    name: {
        label: 'Name', width: 250, input: { type: 'text' },
        render: user => <AdminCell title={fullName(user)} caption={user.email} />,
    },
    role: {
        label: 'Role', width: 135, input: { type: 'select', options: roles },
        render: user => roles.find(role => role.value === user.role)?.label ?? user.role,
    },
    status: {
        label: 'Status', width: 110, render: user => <AdminStatus>{user.status}</AdminStatus>,
        input: { type: 'select', options: [
            { value: 'active', label: 'Active' }, { value: 'pending', label: 'Pending' },
            { value: 'suspended', label: 'Suspended' }, { value: 'archived', label: 'Archived' },
        ] },
    },
    joined: { label: 'Joined', width: 125, render: user => formatAdminDate(user.createdAt) },
    updated: { label: 'Updated', width: 125, hideOnCard: true, render: user => formatAdminDate(user.updatedAt) },
    joinedDate: { label: 'Date joined', input: { type: 'dateRange' } },
    updatedDate: { label: 'Updated date', input: { type: 'dateRange' } },
} satisfies AdminFields<UserResponse>;

const queryMap = {
    filters: {
        name: { field: 'name', operator: 'ilike' },
        role: { field: 'role', operator: 'eq' },
        status: { field: 'status', operator: 'eq' },
        joinedDate: { dateRange: { field: 'createdAt' } },
        updatedDate: { dateRange: { field: 'updatedAt' } },
    },
    sorts: { name: 'name', joined: 'createdAt', updated: 'updatedAt' },
} satisfies AdminQueryMap<keyof typeof fields>;

function UsersData({ viewerId, params, view, children }: AdminTableDataProps<UserResponse>) {
    const { page, ...filters } = params;
    const table = useListUsersQuery({ ...filters, page, viewerId }, { skip: view !== 'table' });
    const cards = useListUsersCardsInfiniteQuery({ ...filters, viewerId }, { skip: view !== 'cards' });
    const [remove] = useDeleteUsersMutation();
    return children({ ...collectionData(view, 'users', table, cards), remove: selection => remove(selection).unwrap() });
}

export function AdminUsers() {
    const [editor, setEditor] = useState<UserResponse | 'new' | null>(null);
    return (
        <>
        <AdminTable title="Manage Users" description="Browse portal accounts by name, role, or status."
            itemName="user" itemPlural="users" dataSource={UsersData} fields={fields} queryMap={queryMap}
            defaultSort="joined:desc" rowLabel={fullName}
            cardDescription={user => user.email} viewTo={user => '/portal/admin/users/' + user.id}
            onEdit={setEditor} onCreate={() => setEditor('new')}
            preventDelete={(user, viewerId) => user.id === viewerId ? 'You can’t delete your own account here.' : undefined} />
        {editor && <UserEditor key={editor === 'new' ? 'new' : editor.id} user={editor === 'new' ? undefined : editor} close={() => setEditor(null)} />}
        </>
    );
}
