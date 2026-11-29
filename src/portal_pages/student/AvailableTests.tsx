import { Button } from 'antd';
import { useNavigate } from 'react-router';
import { AdminCell, PortalCollection, collectionData, formatAdminDate, type AdminFields, type AdminQueryMap, type AdminTableDataProps } from '../../portal_components/PortalCollection';
import { useListAvailableTestsCardsInfiniteQuery, useListAvailableTestsQuery, type AvailableTest } from '../../slices/testAPI';

const fields = {
    name: {
        label: 'Test', width: 280, input: { type: 'text', maxLength: 150 },
        render: test => <AdminCell title={test.name} caption={test.description} captionLimit={78} />,
    },
    type: { label: 'Type', width: 160, input: { type: 'text', maxLength: 64 }, render: test => <AdminCell title={test.type} /> },
    format: {
        label: 'Format', width: 130, input: { type: 'select', options: [{ label: 'Fixed', value: 'fixed' }, { label: 'Randomized', value: 'random' }] },
        render: test => test.selectionMode === 'random' ? 'Randomized' : test.selectionMode === 'fixed' ? 'Fixed' : '—',
    },
    questions: { label: 'Questions', width: 105, render: test => test.questionCount ?? '—' },
    duration: {
        label: 'Time limit (minutes)', width: 145, input: { type: 'number', max: 65_535 },
        render: test => test.timeLimitMinutes === null ? 'No limit' : test.timeLimitMinutes + ' min',
    },
    created: { label: 'Created', width: 120, render: test => formatAdminDate(test.createdAt) },
    timing: { label: 'Timing', input: { type: 'select', options: [{ label: 'Timed', value: 'timed' }, { label: 'Untimed', value: 'untimed' }] } },
    createdDate: { label: 'Created date', input: { type: 'dateRange' } },
} satisfies AdminFields<AvailableTest>;

const queryMap = {
    filters: {
        name: { field: 'search' }, type: { field: 'type' }, format: { field: 'selectionMode' },
        duration: { field: 'timeLimitMinutes' }, timing: { field: 'timing' },
        createdDate: { dateRange: { from: 'createdFrom', before: 'createdBefore' } },
    },
    sorts: { name: 'name', duration: 'timeLimitMinutes', created: 'createdAt' },
} satisfies AdminQueryMap<keyof typeof fields>;

function AvailableTestsData({ viewerId, params, view, children }: AdminTableDataProps<AvailableTest>) {
    const { page, limit, sort, search, type, selectionMode, timeLimitMinutes, timing, createdFrom, createdBefore } = params;
    const query = {
        limit, sort, search: typeof search === 'string' ? search : undefined, type: typeof type === 'string' ? type : undefined,
        selectionMode: typeof selectionMode === 'string' ? selectionMode : undefined,
        timing: typeof timing === 'string' ? timing : undefined,
        timeLimitMinutes: typeof timeLimitMinutes === 'number' ? timeLimitMinutes : undefined,
        createdFrom: typeof createdFrom === 'string' ? createdFrom : undefined,
        createdBefore: typeof createdBefore === 'string' ? createdBefore : undefined,
    };
    const table = useListAvailableTestsQuery({ ...query, page, viewerId }, { skip: view !== 'table' });
    const cards = useListAvailableTestsCardsInfiniteQuery({ ...query, viewerId }, { skip: view !== 'cards' });
    return children(collectionData(view, 'tests', table, cards));
}

export function AvailableTests() {
    const navigate = useNavigate();
    return (
        <PortalCollection title="Take a Test" description="Find an available assessment. You can read its details before starting."
            itemName="test" itemPlural="tests" fields={fields} queryMap={queryMap} dataSource={AvailableTestsData}
            defaultSort="name:asc" rowLabel={test => test.name} cardDescription={test => test.description}
            rowAction={test => <Button type="primary" aria-label={'Take test: ' + test.name}
                onClick={() => navigate('/portal/tests/' + test.id)}>Take test</Button>} />
    );
}
