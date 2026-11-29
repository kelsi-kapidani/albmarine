import { useState } from 'react';
import { collectionData, AdminCell, AdminStatus, AdminTable, formatAdminDate, type AdminFields, type AdminQueryMap, type AdminTableDataProps } from '../../portal_components/PortalCollection';
import { DocumentEditor } from '../../portal_components/AdminEditors';
import { useDeleteDocumentsMutation, useListDocumentsCardsInfiniteQuery, useListDocumentsQuery, type DocumentResponse } from '../../slices/documentAPI';

function formatSize(bytes: number) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

const fields = {
    fileName: {
        label: 'File name', width: 245, input: { type: 'text', maxLength: 255 },
        render: doc => <AdminCell title={doc.originalName} caption={formatSize(doc.sizeBytes)} />,
    },
    owner: {
        label: 'Owner name', width: 175, input: { type: 'text', maxLength: 200 },
        render: doc => <AdminCell title={doc.userName ?? 'Name unavailable'} />,
    },
    kind: {
        label: 'Kind', width: 125, input: { type: 'text', maxLength: 64 },
        render: doc => <span style={{ overflowWrap: 'anywhere', maxWidth: 160, display: 'inline-block' }}>{doc.kind}</span>,
    },
    status: {
        label: 'Status', width: 107, input: { type: 'text', maxLength: 32 },
        render: doc => <AdminStatus>{doc.status}</AdminStatus>,
    },
    uploaded: { label: 'Uploaded', width: 125, render: doc => formatAdminDate(doc.createdAt) },
    uploadedDate: { label: 'Uploaded date', input: { type: 'dateRange' } },
} satisfies AdminFields<DocumentResponse>;

const queryMap = {
    filters: {
        fileName: { field: 'search' }, owner: { field: 'userName' },
        kind: { field: 'kind' }, status: { field: 'status' },
        uploadedDate: { dateRange: { from: 'createdFrom', before: 'createdBefore' } },
    },
    sorts: { fileName: 'originalName', owner: 'userName', uploaded: 'createdAt' },
} satisfies AdminQueryMap<keyof typeof fields>;

function DocumentsData({ viewerId, params, view, children }: AdminTableDataProps<DocumentResponse>) {
    const { page, ...filters } = params;
    const table = useListDocumentsQuery({ ...filters, page, viewerId }, { skip: view !== 'table' });
    const cards = useListDocumentsCardsInfiniteQuery({ ...filters, viewerId }, { skip: view !== 'cards' });
    const [remove] = useDeleteDocumentsMutation();
    return children({ ...collectionData(view, 'documents', table, cards), remove: selection => remove(selection).unwrap() });
}

export function AdminDocuments() {
    const [editor, setEditor] = useState<DocumentResponse | 'new' | null>(null);
    return (
        <>
        <AdminTable title="Manage Documents" description="Browse documents uploaded for portal accounts."
            itemName="document" itemPlural="documents" dataSource={DocumentsData} fields={fields} queryMap={queryMap}
            defaultSort="uploaded:desc" rowLabel={doc => doc.originalName}
            cardDescription={doc => formatSize(doc.sizeBytes)} viewTo={doc => '/portal/admin/documents/' + doc.id}
            onEdit={setEditor} onCreate={() => setEditor('new')} />
        {editor && <DocumentEditor key={editor === 'new' ? 'new' : editor.id} document={editor === 'new' ? undefined : editor} close={() => setEditor(null)} />}
        </>
    );
}
