import { collectionData, AdminCell, AdminStatus, AdminTable, formatAdminDate, type AdminFields, type AdminQueryMap, type AdminTableDataProps } from '../../portal_components/PortalCollection';
import { ScoreCircle } from '../../portal_components/ScoreCircle';
import { useDeleteTestResultsMutation, useListTestResultsCardsInfiniteQuery, useListTestResultsQuery, type TestResultSummary } from '../../slices/testResultAPI';

const fields = {
    test: {
        label: 'Test', width: 240, input: { type: 'text', maxLength: 150 },
        render: result => <AdminCell title={result.testName} caption={result.testType} captionLimit={64} />,
    },
    user: { label: 'Student name', width: 175, input: { type: 'text', maxLength: 200 },
        render: result => <AdminCell title={result.userName ?? 'Name unavailable'} /> },
    status: {
        label: 'Status', width: 110, render: result => <AdminStatus>{result.status}</AdminStatus>,
        input: { type: 'select', options: [{ value: 'pending', label: 'Pending' }, { value: 'final', label: 'Final' }] },
    },
    score: { label: 'Score', width: 90, hideOnCard: true, render: result => result.score === null ? '—' : result.score + '%' },
    submitted: { label: 'Submitted', width: 125, render: result => formatAdminDate(result.submittedAt) },
    finalized: { label: 'Finalized', width: 125, render: result => formatAdminDate(result.finalizedAt) },
    submittedDate: { label: 'Submitted date', input: { type: 'dateRange' } },
    finalizedDate: { label: 'Finalized date', input: { type: 'dateRange' } },
} satisfies AdminFields<TestResultSummary>;

const queryMap = {
    filters: {
        test: { field: 'testName' }, user: { field: 'userName' }, status: { field: 'status' },
        submittedDate: { dateRange: { from: 'submittedFrom', before: 'submittedBefore' } },
        finalizedDate: { dateRange: { from: 'finalizedFrom', before: 'finalizedBefore' } },
    },
    sorts: { test: 'testName', user: 'userName', submitted: 'submittedAt', finalized: 'finalizedAt' },
} satisfies AdminQueryMap<keyof typeof fields>;

function ResultsData({ viewerId, params, view, children }: AdminTableDataProps<TestResultSummary>) {
    const { page, ...filters } = params;
    const table = useListTestResultsQuery({ ...filters, page, viewerId }, { skip: view !== 'table' });
    const cards = useListTestResultsCardsInfiniteQuery({ ...filters, viewerId }, { skip: view !== 'cards' });
    const [remove] = useDeleteTestResultsMutation();
    return children({ ...collectionData(view, 'results', table, cards), remove: selection => remove(selection).unwrap() });
}

export function AdminResults() {
    return (
        <AdminTable title="Manage Results" description="Results appear here when students submit tests. Open Review to grade their answers."
            itemName="result" itemPlural="results" dataSource={ResultsData} fields={fields} queryMap={queryMap}
            defaultSort="submitted:desc" rowLabel={result => result.testName}
            cardDescription={result => result.testType} viewTo={result => '/portal/admin/results/' + result.id}
            cardLead={result => <ScoreCircle score={result.score} size={70} />}
            editTo={result => '/portal/admin/results/' + result.id + '?view=full'} editLabel="Review" />
    );
}
