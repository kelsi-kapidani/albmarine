import { useState } from 'react';
import { collectionData, AdminCell, AdminStatus, AdminTable, formatAdminDate, type AdminFields, type AdminQueryMap, type AdminTableDataProps } from '../../portal_components/PortalCollection';
import { TestEditor } from '../../portal_components/TestEditor';
import { useDeleteTestsMutation, useListTestsCardsInfiniteQuery, useListTestsQuery, type TestResponse } from '../../slices/testAPI';

const formats = [{ value: 'fixed', label: 'Fixed' }, { value: 'random', label: 'Randomized' }];

const fields = {
    name: {
        label: 'Test', width: 260, input: { type: 'text', maxLength: 150 },
        render: test => <AdminCell title={test.name} caption={test.description} captionLimit={78} />,
    },
    status: {
        label: 'Status', width: 110, render: test => <AdminStatus>{test.status}</AdminStatus>,
        input: { type: 'select', options: [
            { value: 'active', label: 'Active' }, { value: 'incomplete', label: 'Incomplete' }, { value: 'archived', label: 'Archived' },
        ] },
    },
    format: {
        label: 'Format', width: 132, input: { type: 'select', options: formats },
        render: test => {
            const count = test.selectionMode === 'fixed' ? test.questionIds.length : test.questionsToSelect;
            return <AdminCell title={test.selectionMode === 'fixed' ? 'Fixed' : 'Randomized'}
                caption={count === null ? undefined : count + (count === 1 ? ' question' : ' questions')} />;
        },
    },
    duration: {
        label: 'Time limit (minutes)', width: 135, input: { type: 'number', max: 65_535 },
        render: test => test.timeLimitMinutes === null ? 'No limit' : test.timeLimitMinutes + ' min',
    },
    created: { label: 'Created', width: 125, render: test => formatAdminDate(test.createdAt) },
    updated: { label: 'Updated', width: 125, hideOnCard: true, render: test => formatAdminDate(test.updatedAt) },
    type: { label: 'Type', width: 150, input: { type: 'text', maxLength: 64 }, render: test => <AdminCell title={test.type} /> },
    timing: { label: 'Timing', input: { type: 'select', options: [{ label: 'Timed', value: 'notnull' }, { label: 'Untimed', value: 'isnull' }] } },
    createdDate: { label: 'Created date', input: { type: 'dateRange' } },
    updatedDate: { label: 'Updated date', input: { type: 'dateRange' } },
} satisfies AdminFields<TestResponse>;

const queryMap = {
    filters: {
        name: { field: 'name', operator: 'ilike' },
        status: { field: 'status', operator: 'eq' },
        format: { field: 'selectionMode', operator: 'eq' },
        duration: { field: 'timeLimitMinutes', operator: 'eq' },
        type: { field: 'type', operator: 'ilike' },
        timing: { field: 'timeLimitMinutes', operator: 'nullCheck' },
        createdDate: { dateRange: { field: 'createdAt' } },
        updatedDate: { dateRange: { field: 'updatedAt' } },
    },
    sorts: { name: 'name', created: 'createdAt', updated: 'updatedAt' },
} satisfies AdminQueryMap<keyof typeof fields>;

function TestsData({ viewerId, params, view, children }: AdminTableDataProps<TestResponse>) {
    const { page, ...filters } = params;
    const table = useListTestsQuery({ ...filters, page, viewerId }, { skip: view !== 'table' });
    const cards = useListTestsCardsInfiniteQuery({ ...filters, viewerId }, { skip: view !== 'cards' });
    const [remove] = useDeleteTestsMutation();
    return children({ ...collectionData(view, 'tests', table, cards), remove: selection => remove(selection).unwrap() });
}

export function AdminTests() {
    const [editor, setEditor] = useState<TestResponse | 'new' | null>(null);
    return (
        <>
        <AdminTable title="Manage Tests" description="Browse fixed and randomized assessments."
            itemName="test" itemPlural="tests" dataSource={TestsData} fields={fields} queryMap={queryMap}
            defaultSort="created:desc" rowLabel={test => test.name}
            cardDescription={test => test.type} viewTo={test => '/portal/admin/tests/' + test.id}
            onEdit={setEditor} onCreate={() => setEditor('new')} />
        {editor && <TestEditor key={editor === 'new' ? 'new' : editor.id} test={editor === 'new' ? undefined : editor} close={() => setEditor(null)} />}
        </>
    );
}
