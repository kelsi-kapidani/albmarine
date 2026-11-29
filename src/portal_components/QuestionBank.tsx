import { Button, Card, Empty, Flex, Grid, Input, Pagination, Table } from 'antd';
import { portalBlue, portalBorder, portalFieldWidth } from './PortalPage';
import { useState } from 'react';
import { AdminCell, AdminStatus, PortalCardDetails, PortalCollection, clipPortalText, collectionData, formatAdminDate, type AdminFields, type AdminQueryMap, type AdminTableDataProps } from './PortalCollection';
import { useDeleteQuestionsMutation, useListQuestionsCardsInfiniteQuery, useListQuestionsQuery, type QuestionResponse } from '../slices/questionAPI';

export const questionTypes = [{ value: 'alternatives', label: 'Multiple choice' }, { value: 'openEnded', label: 'Open-ended' }];

export const questionFields = {
    description: { label: 'Question', width: 340, input: { type: 'text' }, render: row => <AdminCell title={row.description} /> },
    type: {
        label: 'Type', width: 130, input: { type: 'select', options: questionTypes },
        render: row => row.questionType === 'alternatives' ? 'Multiple choice' : 'Open-ended',
    },
    tag: { label: 'Tag', width: 130, input: { type: 'text', maxLength: 100 }, render: row => row.tag ?? '—' },
    created: { label: 'Created', width: 125, render: row => formatAdminDate(row.createdAt) },
    createdDate: { label: 'Created date', input: { type: 'dateRange' } },
} satisfies AdminFields<QuestionResponse>;

const selectedCardFields = [questionFields.type, questionFields.tag, questionFields.created];

export const questionQueries = {
    filters: {
        description: { field: 'description', operator: 'ilike' }, type: { field: 'questionType', operator: 'eq' }, tag: { field: 'tag', operator: 'ilike' },
        createdDate: { dateRange: { field: 'createdAt' } },
    },
    sorts: { description: 'description', type: 'questionType', tag: 'tag', created: 'createdAt' },
} satisfies AdminQueryMap<keyof typeof questionFields>;

export const adminQuestionFields = {
    ...questionFields,
    status: {
        label: 'Status', width: 105, render: row => <AdminStatus>{row.deletedAt ? 'Deleted' : 'Active'}</AdminStatus>,
        input: { type: 'select', options: [{ label: 'Active', value: 'isnull' }, { label: 'Deleted', value: 'notnull' }] },
    },
    updatedDate: { label: 'Updated date', input: { type: 'dateRange' } },
} satisfies AdminFields<QuestionResponse>;

export const adminQuestionQueries = {
    sorts: questionQueries.sorts,
    filters: {
        ...questionQueries.filters, status: { field: 'deletedAt', operator: 'nullCheck' },
        updatedDate: { dateRange: { field: 'updatedAt' } },
    },
} satisfies AdminQueryMap<keyof typeof adminQuestionFields>;

export function QuestionsData({ viewerId, params, view, children }: AdminTableDataProps<QuestionResponse>) {
    const { page, ...filters } = params;
    const table = useListQuestionsQuery({ ...filters, page, viewerId }, { skip: view !== 'table' });
    const cards = useListQuestionsCardsInfiniteQuery({ ...filters, viewerId }, { skip: view !== 'cards' });
    const [remove] = useDeleteQuestionsMutation();
    return children({ ...collectionData(view, 'questions', table, cards), remove: target => remove(target).unwrap() });
}

export function QuestionBank({ selectedIds, onSelect }: { selectedIds: ReadonlySet<number>; onSelect: (question: QuestionResponse) => void }) {
    return <PortalCollection admin readOnly embedded title="Question bank" description="Select a question to add it to the list above."
        fields={questionFields} queryMap={questionQueries} itemName="question" itemPlural="questions" dataSource={QuestionsData}
        defaultSort="created:desc" rowLabel={row => row.description} isSelected={row => selectedIds.has(row.id)} onOpen={onSelect} />;
}

export function SelectedQuestions({ questions, onRemove, onView }: {
    questions: QuestionResponse[]; onRemove?: (id: number) => void; onView?: (id: number) => void;
}) {
    const [search, setSearch] = useState('');
    const [cardPage, setCardPage] = useState(1);
    const { md } = Grid.useBreakpoint();
    const desktop = md ?? (typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches);
    const positions = new Map(questions.map((question, index) => [question.id, index + 1]));
    const position = (id: number) => positions.get(id) ?? 0;
    const term = search.trim().toLowerCase();
    const rows = onView && term ? questions.filter(row =>
        [row.description, row.tag ?? '', row.questionType === 'alternatives' ? 'multiple choice' : 'open-ended']
            .some(label => label.toLowerCase().includes(term))) : questions;
    const pageSize = 10;
    const currentCardPage = Math.min(cardPage, Math.max(1, Math.ceil(rows.length / pageSize)));
    const emptyMessage = term ? 'No matching questions.' : 'No questions selected.';

    return <Flex vertical gap={10}>
        {onView && <Input aria-label="Filter linked questions" placeholder="Filter linked questions" value={search} allowClear style={portalFieldWidth(310)}
            onChange={event => { setSearch(event.target.value); setCardPage(1); }} />}
        {!desktop ? (rows.length ? <>
            <ol className="portal-card-grid portal-selected-questions" start={(currentCardPage - 1) * pageSize + 1}>
                {rows.slice((currentCardPage - 1) * pageSize, currentCardPage * pageSize).map(row => (
                    <li key={row.id}>
                        <Card size="small" style={{ ...portalBorder, height: '100%' }}
                            styles={{ body: { display: 'flex', flexDirection: 'column', height: '100%' } }}>
                            <Flex align="start" gap={8} justify="space-between">
                                <Flex align="start" gap={6} style={{ flex: 1, minWidth: 0 }}>
                                    <strong className="portal-selected-number">#{position(row.id)}</strong>
                                    <h4 className="portal-card-title" title={row.description} style={{ color: portalBlue, margin: '2px 0 10px' }}>
                                        {clipPortalText(row.description, 100)}
                                    </h4>
                                </Flex>
                                {(onView || onRemove) && <Flex gap={4} style={{ flexShrink: 0 }}>
                                    {onView && <Button type="text" size="small" aria-label={'View question ' + position(row.id)}
                                        onClick={() => onView(row.id)}>View</Button>}
                                    {onRemove && <Button type="text" size="small" danger aria-label={'Remove question ' + position(row.id)}
                                        onClick={() => onRemove(row.id)}>Remove</Button>}
                                </Flex>}
                            </Flex>
                            <PortalCardDetails row={row} fields={selectedCardFields} />
                        </Card>
                    </li>
                ))}
            </ol>
            {rows.length > pageSize && <Pagination align="center" size="small" current={currentCardPage} total={rows.length} pageSize={pageSize}
                showSizeChanger={false} onChange={setCardPage} />}
        </> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyMessage} />) :
        <Table<QuestionResponse> className="portal-fluid-table" tableLayout="fixed" size="small" rowKey="id" dataSource={rows}
            pagination={rows.length > pageSize ? { pageSize } : false} locale={{ emptyText: emptyMessage }}
            columns={[
                { key: 'order', title: '#', width: 38, align: 'center', className: 'portal-question-order',
                    sorter: onView ? (a, b) => position(a.id) - position(b.id) : undefined,
                    render: (_, row) => position(row.id) },
                { key: 'description', title: 'Question', width: onView || onRemove ? '39%' : '50%', sorter: onView ? (a, b) => a.description.localeCompare(b.description) : undefined,
                    render: (_, row) => questionFields.description.render(row) },
                { key: 'type', title: 'Type', sorter: onView ? (a, b) => a.questionType.localeCompare(b.questionType) : undefined,
                    render: (_, row) => questionFields.type.render(row) },
                { key: 'tag', title: 'Tag', sorter: onView ? (a, b) => (a.tag ?? '').localeCompare(b.tag ?? '') : undefined,
                    render: (_, row) => questionFields.tag.render(row) },
                ...(onView ? [{ key: 'view', title: '', render: (_: unknown, row: QuestionResponse) =>
                    <Button type="text" aria-label={'View ' + row.description} onClick={() => onView(row.id)}>View</Button> }] : []),
                ...(onRemove ? [{ key: 'remove', title: '', render: (_: unknown, row: QuestionResponse) =>
                    <Button danger type="text" onClick={() => onRemove(row.id)}>Remove</Button> }] : []),
            ]} />}
    </Flex>;
}
