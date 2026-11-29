import { Alert, Button, Card, ConfigProvider, Empty, Flex, Input, InputNumber, Modal, Select, Spin, Table, Tag, Tooltip } from 'antd';
import type { TableProps } from 'antd';
import { Eye, ListChecks, ListFilter, Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useState, type ComponentType, type CSSProperties, type Key, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useGetCurrentUserQuery } from '../slices/authAPI';

type RowWithId = { id: number; deletedAt?: string | null };
type FilterValue = string | number | undefined;
type FilterValues = Record<string, FilterValue>;
type FilterInput =
    | { type: 'text'; maxLength?: number }
    | { type: 'number'; min?: number; max?: number }
    | { type: 'date' }
    | { type: 'select'; options: { label: string; value: string }[] };

export type AdminFields<Row> = Record<string, {
    label: string;
    width?: number;
    render?: (row: Row) => ReactNode;
    input?: FilterInput;
}>;

type FilterRule = { field: string; operator?: 'eq' | 'ilike' | 'gt' | 'gte' | 'lt' | 'lte' };

export type AdminQueryMap<Field extends string = string> = {
    filters: Partial<Record<Field, FilterRule>>;
    sorts: Partial<Record<Field, string>>;
};

type TableParams = { page: number; limit: number; sort?: string; filter?: string } & Record<string, FilterValue>;
type DeleteSelection = { id: number } | { ids: number[] };

export type AdminTableDataProps<Row> = {
    viewerId: number;
    params: TableParams;
    children: (data: {
        rows: Row[];
        total: number;
        loading: boolean;
        failed: boolean;
        retry: () => void;
        remove: (selection: DeleteSelection) => Promise<void>;
    }) => ReactNode;
};

type AdminTableProps<Row extends RowWithId> = {
    title: string;
    description: string;
    itemName: string;
    itemPlural: string;
    fields: AdminFields<Row>;
    queryMap: AdminQueryMap;
    defaultSort: string;
    dataSource: ComponentType<AdminTableDataProps<Row>>;
    rowLabel: (row: Row) => string;
    preventDelete?: (row: Row, viewerId: number) => string | undefined;
    createUnavailable?: string;
    onCreate?: () => void;
    onView?: (row: Row) => void;
};

type Confirmation = { records: { id: number; label: string }[]; bulk: boolean };

const navy = 'var(--albmarine-blue)';
const corners = 5;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

const theme = {
    token: { borderRadius: corners, borderRadiusLG: corners, borderRadiusSM: corners, borderRadiusXS: corners },
    components: {
        Button: { colorPrimary: navy, colorPrimaryHover: navy, colorPrimaryActive: navy },
        Table: { headerBg: '#f3f7fa', headerColor: '#23374a', rowSelectedBg: '#edf4fa' },
        Checkbox: { colorPrimary: navy, colorPrimaryHover: navy },
        Pagination: { colorPrimary: navy, colorPrimaryHover: navy },
        Spin: { colorPrimary: navy },
    },
};

const styles = {
    page: { boxSizing: 'border-box', width: '100%', maxWidth: 1140, minWidth: 0, margin: '0 auto', padding: 'clamp(24px, 4vw, 48px) clamp(12px, 3vw, 36px)', color: '#182636' },
    title: { margin: '4px 0 0', fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', lineHeight: 1.2, color: navy },
    eyebrow: { margin: '0 0 8px', color: navy, fontSize: '0.8125rem', fontWeight: 750, letterSpacing: '0.1em', textTransform: 'uppercase' },
    muted: { margin: '6px 0 0', color: '#4e6074', fontSize: '1rem', lineHeight: 1.5 },
    border: { border: '1px solid #dce5ee', borderRadius: corners },
    filterGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 168px), 1fr))', gap: '12px 16px' },
    caption: { fontSize: '0.8125rem', lineHeight: 1.4, color: '#536579', overflowWrap: 'anywhere' },
    status: { margin: 0, border: '1px solid #dce5ee', borderRadius: corners, background: '#f3f7fa', color: navy, padding: '1px 7px', textTransform: 'capitalize' },
} satisfies Record<string, CSSProperties>;

export function formatAdminDate(value: string | null | undefined) {
    const date = value ? new Date(value) : undefined;
    return date && Number.isFinite(date.getTime()) ? dateFormat.format(date) : '—';
}

export function AdminStatus({ children }: { children: ReactNode }) {
    return <Tag style={styles.status}>{children}</Tag>;
}

export function AdminCell({ title, caption }: { title: string; caption?: string }) {
    return (
        <div style={{ maxWidth: 380, minWidth: 0 }}>
            <div title={title} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 550 }}>{title}</div>
            {caption && <div style={styles.caption}>{caption}</div>}
        </div>
    );
}

function readFilter(value: FilterValue): FilterValue {
    if (typeof value === 'string') return value.trim() || undefined;
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function buildAdminParams(queryMap: AdminQueryMap, filters: FilterValues, sort: string, page: number, limit: number): TableParams {
    const [sortKey, direction] = sort.split(':');
    const sortField = queryMap.sorts[sortKey];
    const params: TableParams = { page, limit };

    if (sortField && (direction === 'asc' || direction === 'desc')) {
        params.sort = sortField + ':' + direction;
    }

    const terms: string[] = [];
    for (const [key, rule] of Object.entries(queryMap.filters)) {
        const value = readFilter(filters[key]);
        if (!rule || value === undefined) continue;

        if (rule.operator) {
            if (!String(value).includes(';')) terms.push([rule.field, rule.operator, value].join(':'));
        } else {
            params[rule.field] = value;
        }
    }

    if (terms.length) params.filter = terms.join(';');
    return params;
}

export function AdminTable<Row extends RowWithId>(props: AdminTableProps<Row>) {
    const session = useGetCurrentUserQuery();
    const user = session.data?.user;

    return (
        <ConfigProvider theme={theme}>
            {user?.role === 'admin' && !session.isError ? (
                <TableContent key={user.id} {...props} viewerId={user.id} />
            ) : (
                <Flex vertical gap={12} align="center" justify="center" style={{ ...styles.page, minHeight: '35vh' }}>
                    {session.isFetching ? <Spin aria-label="Checking session" /> : (
                        <>
                            <Alert showIcon type="warning" message="This page is for administrators." />
                            <Link to="/portal" style={{ color: navy }}>Back to your profile</Link>
                        </>
                    )}
                </Flex>
            )}
        </ConfigProvider>
    );
}

function TableContent<Row extends RowWithId>({
    title, description, itemName, itemPlural, fields, queryMap, defaultSort, dataSource: DataSource,
    viewerId, rowLabel, preventDelete, createUnavailable, onCreate, onView,
}: AdminTableProps<Row> & { viewerId: number }) {
    const uid = useId();
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [sort, setSort] = useState(defaultSort);
    const [filters, setFilters] = useState<FilterValues>({});
    const [requestFilters, setRequestFilters] = useState(filters);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [selecting, setSelecting] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Key[]>([]);
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteFailed, setDeleteFailed] = useState(false);

    const [sortKey, direction] = sort.split(':');
    const entries = Object.entries(fields);
    const filterFields = entries.filter(([key, field]) => field.input && queryMap.filters[key]);
    const filterCount = filterFields.filter(([key]) => readFilter(filters[key]) !== undefined).length;
    const invalidField = filterFields.find(([key]) => queryMap.filters[key]?.operator && String(filters[key] ?? '').includes(';'))?.[0];
    const filtersPending = filters !== requestFilters;

    useEffect(() => {
        if (!filtersPending || invalidField) return;
        const timer = window.setTimeout(() => {
            setPage(1);
            setRequestFilters(filters);
        }, 300);
        return () => window.clearTimeout(timer);
    }, [filters, filtersPending, invalidField]);

    function changeFilter(key: string, value: FilterValue) {
        setSelectedIds([]);
        setFilters(previous => ({ ...previous, [key]: value }));
    }

    function clearFilters() {
        const empty: FilterValues = {};
        setSelectedIds([]);
        setPage(1);
        setFilters(empty);
        setRequestFilters(empty);
    }

    function changeSort(next: string) {
        setSelectedIds([]);
        setPage(1);
        setSort(next);
    }

    function blockedReason(row: Row) {
        return row.deletedAt ? 'This record is already deleted.' : preventDelete?.(row, viewerId);
    }

    function openDelete(rows: Row[], bulk: boolean) {
        if (!rows.length || rows.some(blockedReason)) return;
        setDeleteFailed(false);
        setConfirmation({ bulk, records: rows.map(row => ({ id: row.id, label: rowLabel(row) })) });
    }

    const handleTableChange: NonNullable<TableProps<Row>['onChange']> = (pagination, _filters, sorter, extra) => {
        if (extra.action === 'sort') {
            const result = Array.isArray(sorter) ? sorter[0] : sorter;
            if (typeof result?.columnKey === 'string' && queryMap.sorts[result.columnKey] && result.order) {
                changeSort(result.columnKey + ':' + (result.order === 'ascend' ? 'asc' : 'desc'));
            }
        } else if (extra.action === 'paginate') {
            const nextLimit = pagination.pageSize ?? limit;
            setSelectedIds([]);
            setPage(nextLimit === limit ? pagination.current ?? 1 : 1);
            setLimit(nextLimit);
        }
    };

    const sortOptions = entries.flatMap(([key, field]) => queryMap.sorts[key] ? [
        { value: key + ':asc', label: field.label + ' (ascending)' },
        { value: key + ':desc', label: field.label + ' (descending)' },
    ] : []);

    return (
        <DataSource viewerId={viewerId} params={buildAdminParams(queryMap, requestFilters, sort, page, limit)}>
            {({ rows, total, loading, failed, retry, remove }) => {
                const busy = loading || deleting || filtersPending || failed;
                const selectedRows = rows.filter(row => selectedIds.includes(row.id) && !blockedReason(row));
                const canConfirm = confirmation?.records.every(record => rows.some(row => row.id === record.id && !blockedReason(row)));

                async function confirmDelete() {
                    if (!confirmation || busy || !canConfirm) return;

                    const ids = confirmation.records.map(record => record.id);
                    const selection = confirmation.bulk ? { ids } : { id: ids[0] };
                    setDeleting(true);
                    setDeleteFailed(false);
                    try {
                        await remove(selection);
                        const lastPage = Math.max(1, Math.ceil((total - ids.length) / limit));
                        if (page > lastPage) setPage(lastPage);
                        setSelectedIds([]);
                        setConfirmation(null);
                    } catch {
                        setDeleteFailed(true);
                    } finally {
                        setDeleting(false);
                    }
                }

                const columns: NonNullable<TableProps<Row>['columns']> = entries.flatMap(([key, field]) => {
                    const renderCell = field.render;
                    return renderCell ? [{
                        key, title: field.label, width: field.width, sorter: !!queryMap.sorts[key],
                        sortOrder: sortKey === key ? (direction === 'asc' ? 'ascend' as const : 'descend' as const) : null,
                        render: (_value: unknown, row: Row) => renderCell(row),
                    }] : [];
                });

                if (!selecting) {
                    columns.push({
                        key: 'actions', title: 'Actions', width: 90,
                        render: (_, row) => (
                            <Flex gap={6}>
                                <Tooltip title={onView ? 'View details' : 'The detail page hasn’t been added yet.'}>
                                    <span><Button type="text" disabled={!onView} icon={<Eye size={17} />}
                                        aria-label={'View ' + rowLabel(row)} onClick={() => onView?.(row)} /></span>
                                </Tooltip>
                                <Tooltip title={blockedReason(row) ?? 'Delete'}>
                                    <span><Button type="text" danger disabled={busy || !!blockedReason(row)} icon={<Trash2 size={17} />}
                                        aria-label={'Delete ' + rowLabel(row)} onClick={() => openDelete([row], false)} /></span>
                                </Tooltip>
                            </Flex>
                        ),
                    });
                }

                return (
                    <section style={styles.page} aria-labelledby={uid + '-title'}>
                        <header style={{ marginBottom: 20 }}>
                            <p style={styles.eyebrow}>Portal administration</p>
                            <Flex gap={12} wrap align="end" justify="space-between">
                                <div>
                                    <h1 id={uid + '-title'} style={styles.title}>{title}</h1>
                                    <p style={styles.muted}>{description}</p>
                                </div>
                                <Link to="/portal" style={{ color: navy, fontWeight: 650 }}>Back to your profile</Link>
                            </Flex>
                        </header>

                        <Flex gap={8} wrap align="center" justify="space-between" style={{ marginBottom: 12 }}>
                            <Flex gap={8} wrap align="center">
                                <Tooltip title={onCreate ? undefined : createUnavailable ?? 'The creation form hasn’t been added yet.'}>
                                    <span><Button type="primary" icon={<Plus size={17} />} disabled={!onCreate} onClick={onCreate}>Create {itemName}</Button></span>
                                </Tooltip>
                                {!!filterFields.length && (
                                    <Button icon={<ListFilter size={17} />} aria-controls={filtersOpen ? uid + '-filters' : undefined} aria-expanded={filtersOpen}
                                        onClick={() => setFiltersOpen(open => !open)}>Filters{filterCount ? ' (' + filterCount + ')' : ''}</Button>
                                )}
                                <Button icon={<ListChecks size={17} />} aria-pressed={selecting}
                                    onClick={() => { setSelecting(!selecting); setSelectedIds([]); }}>{selecting ? 'Exit selection' : 'Select multiple'}</Button>
                                {selecting && (
                                    <Button danger icon={<Trash2 size={17} />} disabled={busy || !selectedRows.length}
                                        onClick={() => openDelete(selectedRows, true)}>Delete selected ({selectedRows.length})</Button>
                                )}
                            </Flex>
                            {!!sortOptions.length && (
                                <Flex gap={8} align="center">
                                    <label htmlFor={uid + '-sort'}>Sort by</label>
                                    <Select id={uid + '-sort'} style={{ minWidth: 195 }} value={sort} onChange={changeSort} options={sortOptions} />
                                </Flex>
                            )}
                        </Flex>

                        {filtersOpen && (
                            <Card id={uid + '-filters'} style={{ ...styles.border, marginBottom: 12 }} styles={{ body: { padding: 16 } }}>
                                <div style={styles.filterGrid}>
                                    {filterFields.map(([key, field]) => {
                                        const input = field.input;
                                        if (!input) return null;
                                        const id = uid + '-' + key;
                                        const value = filters[key];

                                        return (
                                            <div key={key}>
                                                <label htmlFor={id} style={{ display: 'block', marginBottom: 6 }}>{field.label}</label>
                                                {input.type === 'select' ? (
                                                    <Select id={id} value={typeof value === 'string' ? value : undefined} options={input.options}
                                                        onChange={next => changeFilter(key, next)} allowClear placeholder="Any" style={{ width: '100%' }} />
                                                ) : input.type === 'number' ? (
                                                    <InputNumber id={id} value={typeof value === 'number' ? value : null}
                                                        onChange={next => changeFilter(key, next ?? undefined)} precision={0}
                                                        min={input.min ?? 1} max={input.max ?? Number.MAX_SAFE_INTEGER} style={{ width: '100%' }} />
                                                ) : (
                                                    <Input id={id} type={input.type} value={value ?? ''} maxLength={input.type === 'text' ? input.maxLength ?? 120 : undefined}
                                                        status={invalidField === key ? 'error' : undefined} onChange={event => changeFilter(key, event.target.value)} />
                                                )}
                                                {invalidField === key && <div role="alert" style={{ color: '#a62830' }}>Remove the semicolon to apply this filter.</div>}
                                            </div>
                                        );
                                    })}
                                </div>
                                <Button style={{ marginTop: 12 }} onClick={clearFilters}>Clear filters</Button>
                            </Card>
                        )}

                        {failed && <Alert type="error" showIcon message={'Couldn’t load the ' + itemPlural + '.'}
                            action={<Button size="small" onClick={retry}>Retry</Button>} style={{ marginBottom: 12 }} />}

                        <Table<Row>
                            rowKey="id" size="middle" columns={columns} dataSource={rows} loading={loading}
                            scroll={{ x: 'max-content' }} style={styles.border}
                            sortDirections={['ascend', 'descend', 'ascend']} onChange={handleTableChange}
                            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={failed ? 'The list could not be loaded.' : 'No ' + itemPlural + ' found.'} /> }}
                            pagination={{
                                current: page, pageSize: limit, total, showSizeChanger: true, pageSizeOptions: [10, 20, 50],
                                showTotal: count => count + ' ' + (count === 1 ? itemName : itemPlural),
                            }}
                            rowSelection={selecting ? {
                                selectedRowKeys: selectedRows.map(row => row.id), onChange: setSelectedIds,
                                getCheckboxProps: row => ({ disabled: busy || !!blockedReason(row), title: blockedReason(row) }),
                            } : undefined}
                        />

                        <Modal open={!!confirmation} title={confirmation?.bulk ? 'Delete selected ' + itemPlural + '?' : 'Delete this ' + itemName + '?'}
                            okText={confirmation?.bulk ? 'Delete ' + confirmation.records.length + ' selected' : 'Delete'}
                            okButtonProps={{ danger: true, disabled: busy || !canConfirm }}
                            onOk={() => void confirmDelete()} confirmLoading={deleting} maskClosable={false}
                            cancelButtonProps={{ disabled: deleting }} closable={!deleting} keyboard={!deleting}
                            onCancel={() => { if (!deleting) setConfirmation(null); }}>
                            <p>These records will be removed from the active list. This is not a permanent delete.</p>
                            <ul style={{ maxHeight: '35vh', overflowY: 'auto', paddingInlineStart: 22 }}>
                                {confirmation?.records.map(record => <li key={record.id}>{record.label} (#{record.id})</li>)}
                            </ul>
                            {confirmation && !loading && !canConfirm && <p>The list changed. Close this dialog and select the rows again.</p>}
                            {deleteFailed && <Alert type="error" showIcon message="Delete failed. Please try again." />}
                        </Modal>
                    </section>
                );
            }}
        </DataSource>
    );
}
