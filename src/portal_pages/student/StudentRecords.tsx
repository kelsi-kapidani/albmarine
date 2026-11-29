import { Button, Modal } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AdminCell, AdminStatus, PortalCollection, collectionData, formatAdminDate, type AdminFields, type AdminQueryMap, type AdminTableDataProps } from '../../portal_components/PortalCollection';
import { PortalFacts, portalBlue, portalResourceUrl } from '../../portal_components/PortalPage';
import { ScoreCircle } from '../../portal_components/ScoreCircle';
import { useListDocumentsCardsInfiniteQuery, useListDocumentsQuery, type DocumentResponse } from '../../slices/documentAPI';
import { useListTestResultsCardsInfiniteQuery, useListTestResultsQuery, type TestResultSummary } from '../../slices/testResultAPI';

const resultFields = {
    test: { label: 'Test', width: 250, input: { type: 'text', maxLength: 150 },
        render: result => <AdminCell title={result.testName} caption={result.testType} captionLimit={64} /> },
    status: {
        label: 'Status', width: 110, render: result => <AdminStatus>{result.status === 'final' ? 'Final' : 'Pending review'}</AdminStatus>,
        input: { type: 'select', options: [{ label: 'Final', value: 'final' }, { label: 'Pending review', value: 'pending' }] },
    },
    score: { label: 'Score', width: 90, hideOnCard: true, render: result => result.score === null ? 'Not graded' : result.score + '%' },
    submitted: { label: 'Submitted', width: 125, render: result => formatAdminDate(result.submittedAt) },
    finalized: { label: 'Finalized', width: 125, render: result => formatAdminDate(result.finalizedAt) },
    submittedDate: { label: 'Submitted date', input: { type: 'dateRange' } },
    finalizedDate: { label: 'Finalized date', input: { type: 'dateRange' } },
} satisfies AdminFields<TestResultSummary>;

const resultQueries = {
    filters: {
        test: { field: 'testName' }, status: { field: 'status' },
        submittedDate: { dateRange: { from: 'submittedFrom', before: 'submittedBefore' } },
        finalizedDate: { dateRange: { from: 'finalizedFrom', before: 'finalizedBefore' } },
    },
    sorts: { test: 'testName', submitted: 'submittedAt', finalized: 'finalizedAt' },
} satisfies AdminQueryMap<keyof typeof resultFields>;

function ResultsData({ viewerId, params, view, children }: AdminTableDataProps<TestResultSummary>) {
    const { page, ...paramsWithoutPage } = params;
    const query = { ...paramsWithoutPage, viewerId, userId: Number(params.userId ?? viewerId) };
    const table = useListTestResultsQuery({ ...query, page }, { skip: view !== 'table' });
    const cards = useListTestResultsCardsInfiniteQuery(query, { skip: view !== 'cards' });
    return children(collectionData(view, 'results', table, cards));
}

export function StudentResults({ ownerId }: { ownerId?: number }) {
    const navigate = useNavigate();
    return <PortalCollection title={ownerId ? 'Related test results' : 'Your Results'}
        description={ownerId ? '' : 'Open a result to see the score, status, and review when available.'}
        admin={!!ownerId} embedded={!!ownerId} readOnly defaultView="cards"
        fixedParams={ownerId ? { userId: ownerId } : undefined}
        itemName="result" itemPlural="results" fields={resultFields} queryMap={resultQueries} dataSource={ResultsData}
        defaultSort="submitted:desc" rowLabel={result => result.testName}
        cardDescription={result => result.testType}
        cardLead={result => <ScoreCircle score={result.score} size={70} />}
        onOpen={result => navigate((ownerId ? '/portal/admin/results/' : '/portal/results/') + result.id)} />;
}

export function formatDocumentSize(bytes: number) {
    return bytes >= 1_048_576 ? (bytes / 1_048_576).toFixed(1) + ' MB' : (bytes / 1024).toFixed(1) + ' KB';
}

const documentFields = {
    file: { label: 'File name', width: 260, input: { type: 'text', maxLength: 255 }, render: doc => <AdminCell title={doc.originalName} /> },
    kind: { label: 'Document type', width: 125, input: { type: 'text', maxLength: 64 }, hideOnCard: true,
        render: doc => <span style={{ overflowWrap: 'anywhere' }}>{doc.kind}</span> },
    status: { label: 'Status', width: 105, input: { type: 'text', maxLength: 32 }, render: doc => <AdminStatus>{doc.status}</AdminStatus> },
    size: { label: 'Size', width: 100, render: doc => formatDocumentSize(doc.sizeBytes) },
    uploaded: { label: 'Uploaded', width: 125, render: doc => formatAdminDate(doc.createdAt) },
    uploadedDate: { label: 'Uploaded date', input: { type: 'dateRange' } },
} satisfies AdminFields<DocumentResponse>;

const documentQueries = {
    filters: {
        file: { field: 'search' }, kind: { field: 'kind' }, status: { field: 'status' },
        uploadedDate: { dateRange: { from: 'createdFrom', before: 'createdBefore' } },
    },
    sorts: { file: 'originalName', uploaded: 'createdAt' },
} satisfies AdminQueryMap<keyof typeof documentFields>;

function DocumentsData({ viewerId, params, view, children }: AdminTableDataProps<DocumentResponse>) {
    const { page, ...paramsWithoutPage } = params;
    const query = { ...paramsWithoutPage, viewerId, userId: Number(params.userId ?? viewerId) };
    const table = useListDocumentsQuery({ ...query, page }, { skip: view !== 'table' });
    const cards = useListDocumentsCardsInfiniteQuery(query, { skip: view !== 'cards' });
    return children(collectionData(view, 'documents', table, cards));
}

export function StudentDocuments({ ownerId }: { ownerId?: number }) {
    const [opened, setOpened] = useState<DocumentResponse | null>(null);
    const href = opened ? portalResourceUrl(opened.downloadUrl) : '';

    return <>
        <PortalCollection title={ownerId ? 'Related documents' : 'Your Documents'}
            description={ownerId ? '' : 'Open a document to see its details or download the file.'}
            admin={!!ownerId} embedded={!!ownerId} readOnly defaultView="cards"
            fixedParams={ownerId ? { userId: ownerId } : undefined}
            itemName="document" itemPlural="documents" fields={documentFields}
            queryMap={documentQueries} dataSource={DocumentsData} defaultSort="uploaded:desc"
            rowLabel={doc => doc.originalName} cardDescription={doc => doc.kind} onOpen={setOpened} />
        <Modal centered className="portal-dialog" title={opened?.originalName ?? 'Document'} open={!!opened} onCancel={() => setOpened(null)}
            footer={href ? <Button type="primary" style={{ background: portalBlue }} href={href}>Download</Button> : null}>
            {!!opened && <PortalFacts heading="Document information" items={[
                { label: 'Owner', children: opened.userName ?? 'Name unavailable' },
                { label: 'Document type', children: opened.kind },
                { label: 'Status', children: opened.status },
                { label: 'Uploaded', children: formatAdminDate(opened.createdAt) },
                { label: 'File size', children: formatDocumentSize(opened.sizeBytes) },
                { label: 'File type', children: opened.mimeType },
            ]} />}
        </Modal>
    </>;
}

// Keep existing imports working while the frontend route is renamed.
export { StudentDocuments as StudentCertificates };
