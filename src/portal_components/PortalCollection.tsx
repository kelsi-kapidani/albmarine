import { Alert, Button, Card, Checkbox, ConfigProvider, DatePicker, Empty, Flex, Grid, Input, InputNumber, Modal, Select, Spin, Table, Tag, Tooltip } from 'antd';
import type { TableProps } from 'antd';
import { Eye, LayoutGrid, ListChecks, ListFilter, Pencil, Plus, Table2, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ComponentProps, type ComponentType, type CSSProperties, type Key, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useGetCurrentUserQuery } from '../slices/authAPI';
import { PortalBackLink, portalBlue, portalTheme } from './PortalPage';

type RowWithId = { id: number; deletedAt?: string | null };
type DateRange = NonNullable<Parameters<NonNullable<ComponentProps<typeof DatePicker.RangePicker>['onChange']>>[0]>;
type FilterParam = string | number | undefined;
type FilterValue = FilterParam | DateRange;
type FilterValues = Record<string, FilterValue>;
type FilterInput =
    | { type: 'text'; maxLength?: number }
    | { type: 'number'; min?: number; max?: number }
    | { type: 'dateRange' }
    | { type: 'select'; options: { label: string; value: string }[] };

export type AdminFields<Row> = Record<string, {
    label: string;
    width?: number;
    render?: (row: Row) => ReactNode;
    input?: FilterInput;
    hideOnCard?: boolean;
}>;

type FilterRule =
    | { field: string; operator?: 'eq' | 'ilike' | 'gt' | 'gte' | 'lt' | 'lte' | 'nullCheck' }
    | { dateRange: { field: string } | { from: string; before: string } };

export type AdminQueryMap<Field extends string = string> = {
    filters: Partial<Record<Field, FilterRule>>;
    sorts: Partial<Record<Field, string>>;
};

type TableParams = { page: number; limit: number; sort?: string; filter?: string } & Record<string, FilterParam>;
type DeleteSelection = { id: number } | { ids: number[] };
type CollectionView = 'table' | 'cards';

type CollectionData<Row> = {
    rows: Row[];
    total: number;
    loading: boolean;
    failed: boolean;
    retry: () => void;
    hasMore?: boolean;
    loadMore?: () => void;
    remove?: (selection: DeleteSelection) => Promise<void>;
};

export type AdminTableDataProps<Row> = {
    viewerId: number;
    params: TableParams;
    view: CollectionView;
    children: (data: CollectionData<Row>) => ReactNode;
};

type CollectionProps<Row extends RowWithId> = {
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
    onCreate?: () => void;
    createUnavailable?: string;
    onView?: (row: Row) => void;
    viewTo?: (row: Row) => string;
    onEdit?: (row: Row) => void;
    editTo?: (row: Row) => string;
    editLabel?: string;
    admin?: boolean;
    readOnly?: boolean;
    embedded?: boolean;
    defaultView?: 'responsive' | 'cards';
    onOpen?: (row: Row) => void;
    rowAction?: (row: Row) => ReactNode;
    cardDescription?: (row: Row) => ReactNode;
    cardLead?: (row: Row) => ReactNode;
    isSelected?: (row: Row) => boolean;
    fixedParams?: Record<string, FilterParam>;
};

type QueryState<Payload> = {
    currentData?: Payload;
    isFetching: boolean;
    isError: boolean;
    refetch: () => unknown;
};

type CardsState<Payload> = QueryState<{ pages: Payload[] }> & {
    hasNextPage: boolean;
    fetchNextPage: () => unknown;
};

type CollectionPage<Row, ItemKey extends string> = Record<ItemKey, Row[]> & { pagination: { total: number } };

export function collectionData<Row extends RowWithId, ItemKey extends string>(
    view: CollectionView,
    key: ItemKey,
    table: QueryState<CollectionPage<Row, ItemKey>>,
    cards: CardsState<CollectionPage<Row, ItemKey>>,
): CollectionData<Row> {
    if (view === 'table') {
        return {
            rows: table.currentData?.[key] ?? [], total: table.currentData?.pagination.total ?? 0,
            loading: table.isFetching, failed: table.isError, retry: () => void table.refetch(),
        };
    }

    const pages = cards.currentData?.pages ?? [];
    const rows = new Map<number, Row>();
    for (const page of pages) for (const row of page[key]) rows.set(row.id, row);

    return {
        rows: [...rows.values()], total: pages[0]?.pagination.total ?? 0, loading: cards.isFetching, failed: cards.isError,
        retry: () => void cards.refetch(), hasMore: cards.hasNextPage, loadMore: () => void cards.fetchNextPage(),
    };
}

type Confirmation = { records: { id: number; label: string }[]; bulk: boolean };

const navy = portalBlue;
const corners = 5;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

const theme = {
    ...portalTheme,
    components: {
        ...portalTheme.components,
        Table: { headerBg: '#f3f7fa', headerColor: '#23374a', rowSelectedBg: '#edf4fa' },
        Pagination: { colorPrimary: navy, colorPrimaryHover: navy },
    },
};

const styles = {
    page: { boxSizing: 'border-box', width: '100%', maxWidth: 1480, minWidth: 0, margin: '0 auto',
        padding: 'clamp(12px, 2vw, 24px) clamp(12px, 3vw, 36px) clamp(24px, 4vw, 48px)', color: '#182636' },
    title: { margin: '4px 0 0', fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', lineHeight: 1.2, color: navy },
    muted: { margin: '6px 0 0', color: '#4e6074', fontSize: '1rem', lineHeight: 1.5 },
    border: { border: '1px solid #dce5ee', borderRadius: corners },
    filterControl: { width: '100%', minWidth: 0 },
    caption: { fontSize: '0.8125rem', lineHeight: 1.4, color: '#536579', overflowWrap: 'anywhere' },
    status: { margin: 0, border: '1px solid #dce5ee', borderRadius: corners, background: '#f3f7fa', color: navy, padding: '1px 7px', textTransform: 'capitalize' },
    card: { boxSizing: 'border-box', width: '100%', minWidth: 0 },
    actionLink: { display: 'inline-flex', alignItems: 'center', gap: 5, minHeight: 28, paddingInline: 5, borderRadius: corners, color: navy },
} satisfies Record<string, CSSProperties>;

export function formatAdminDate(value: string | null | undefined) {
    const date = value ? new Date(value) : undefined;
    return date && Number.isFinite(date.getTime()) ? dateFormat.format(date) : '—';
}

export function AdminStatus({ children }: { children: ReactNode }) {
    const status = typeof children === 'string' ? children.trim().toLowerCase() : '';
    const colors = status.startsWith('pending') ? {
        color: 'var(--albmarine-pending-ink)', background: 'var(--albmarine-pending-surface)', borderColor: 'var(--albmarine-pending-border)',
    } :
        status === 'incomplete' ? { color: '#a1242d', background: '#fff1ef', borderColor: '#f1bab8' } :
            ['complete', 'completed', 'final', 'active'].includes(status) ? { background: '#eaf3fb', borderColor: '#c7dced' } : {};
    return <Tag title={typeof children === 'string' ? children : undefined} style={{
        ...styles.status, ...colors, maxWidth: '100%', paddingInline: 5, overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'middle',
    }}>{children}</Tag>;
}

export function clipPortalText(text: string, limit: number) {
    const oneLine = text.trim().replace(/\s+/g, ' ');
    const characters = Array.from(oneLine);
    return characters.length > limit ? characters.slice(0, limit - 1).join('').trimEnd() + '…' : oneLine;
}

export function AdminCell({ title, caption, captionLimit }: { title: string; caption?: string; captionLimit?: number }) {
    const clipped = captionLimit !== undefined;
    return (
        <div style={{ minWidth: 0 }}>
            <div title={title} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 550 }}>{title}</div>
            {(caption || clipped) && <div title={caption} style={clipped ?
                { ...styles.caption, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } : styles.caption}>
                {clipped ? clipPortalText(caption ?? '', captionLimit) || '\u00a0' : caption}
            </div>}
        </div>
    );
}

export function PortalCardDetails<Row>({ row, fields }: { row: Row; fields: readonly Pick<AdminFields<Row>[string], 'label' | 'render'>[] }) {
    return (
        <dl className="portal-card-details">
            {fields.map(field => <div key={field.label}>
                <dt>{field.label}</dt><dd>{field.render?.(row)}</dd>
            </div>)}
        </dl>
    );
}

function readFilter(value: FilterValue): FilterParam {
    if (typeof value === 'string') return value.trim() || undefined;
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function portalDateBoundary(value: DateRange[number], afterDay = false): string | undefined {
    if (!value?.isValid()) return undefined;
    const date = value.toDate();
    date.setHours(0, 0, 0, 0);
    // Preserve an inclusive end date without assuming every local day has 24 hours.
    if (afterDay) date.setDate(date.getDate() + 1);
    return date.toISOString();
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
        if (!rule) continue;
        const selected = filters[key];
        if ('dateRange' in rule) {
            if (!Array.isArray(selected)) continue;
            const start = portalDateBoundary(selected[0]);
            const before = portalDateBoundary(selected[1], true);
            if ('field' in rule.dateRange) {
                if (start) terms.push([rule.dateRange.field, 'gte', start].join(':'));
                if (before) terms.push([rule.dateRange.field, 'lt', before].join(':'));
            } else {
                if (start) params[rule.dateRange.from] = start;
                if (before) params[rule.dateRange.before] = before;
            }
            continue;
        }
        const value = readFilter(selected);
        if (value === undefined) continue;

        if (rule.operator === 'nullCheck') {
            if (value === 'isnull' || value === 'notnull') terms.push([rule.field, value].join(':'));
        } else if (rule.operator) {
            if (!String(value).includes(';')) terms.push([rule.field, rule.operator, value].join(':'));
        } else {
            params[rule.field] = value;
        }
    }

    if (terms.length) params.filter = terms.join(';');
    return params;
}

export function AdminTable<Row extends RowWithId>(props: CollectionProps<Row>) {
    return <PortalCollection {...props} admin />;
}

export function PortalCollection<Row extends RowWithId>(props: CollectionProps<Row>) {
    const session = useGetCurrentUserQuery();
    const user = session.data?.user;

    return (
        <ConfigProvider theme={theme}>
            {user && !session.isError && (!props.admin || user.role === 'admin') ? (
                <CollectionContent key={user.id} {...props} viewerId={user.id} />
            ) : (
                <Flex vertical gap={12} align="center" justify="center" style={{ ...styles.page, minHeight: '35vh' }}>
                    {session.isFetching ? <Spin aria-label="Checking session" /> : (
                        <>
                            <Alert showIcon type="warning" message={props.admin ? 'This page is for administrators.' : 'Please sign in to continue.'} />
                            <PortalBackLink />
                        </>
                    )}
                </Flex>
            )}
        </ConfigProvider>
    );
}

function MoreCards({ count, total, label, loading, failed, hasMore, loadMore }: {
    count: number; total: number; label: string; loading: boolean; failed: boolean; hasMore?: boolean; loadMore?: () => void;
}) {
    const sentinel = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!sentinel.current || !hasMore || !loadMore || loading || failed || !('IntersectionObserver' in window)) return;
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                observer.disconnect();
                loadMore();
            }
        }, { rootMargin: '140px 0px' });
        observer.observe(sentinel.current);
        return () => observer.disconnect();
    }, [hasMore, loadMore, loading, failed]);

    return (
        <Flex ref={sentinel} gap={10} wrap justify="center" align="center" style={{ minHeight: 48, paddingTop: 10 }}>
            {count > 0 && <span aria-live="polite">{count} of {total} {label}</span>}
            {loading ? <Spin aria-label="Loading cards" /> : hasMore && !failed && <Button onClick={loadMore}>Load more</Button>}
        </Flex>
    );
}

function CollectionContent<Row extends RowWithId>({
    title, description, itemName, itemPlural, fields, queryMap, defaultSort, dataSource: DataSource,
    viewerId, rowLabel, preventDelete, onCreate, createUnavailable, onView, viewTo, onEdit, editTo, editLabel = 'Edit', admin, readOnly = false,
    embedded = false, defaultView = 'responsive', onOpen, rowAction, cardDescription, cardLead, isSelected, fixedParams,
}: CollectionProps<Row> & { viewerId: number }) {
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
    const [chosenView, setChosenView] = useState<CollectionView>();
    const screens = Grid.useBreakpoint();
    const desktop = screens.md ?? (typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches);
    const view = chosenView ?? (defaultView === 'cards' || !desktop ? 'cards' : 'table');
    const manage = admin && !readOnly;

    const [sortKey, direction] = sort.split(':');
    const entries = Object.entries(fields);
    const filterFields = entries.filter(([key, field]) => field.input && queryMap.filters[key]);
    const filterCount = filterFields.filter(([key]) => {
        const value = filters[key];
        return Array.isArray(value) ? value.some(date => !!date?.isValid()) : readFilter(value) !== undefined;
    }).length;
    const invalidField = filterFields.find(([key]) => {
        const rule = queryMap.filters[key];
        const value = filters[key];
        return rule && 'operator' in rule && rule.operator && typeof value === 'string' && value.includes(';');
    })?.[0];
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

    function changeView(next: CollectionView) {
        if (next === view) return;
        setChosenView(next);
        setPage(1);
        setSelectedIds([]);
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
        <DataSource viewerId={viewerId} view={view} params={{ ...buildAdminParams(queryMap, requestFilters, sort, page, limit), ...fixedParams }}>
            {({ rows, total, loading, failed, retry, remove, hasMore, loadMore }) => {
                const busy = loading || deleting || filtersPending || failed;
                const selectedRows = rows.filter(row => selectedIds.includes(row.id) && !blockedReason(row));
                const canConfirm = confirmation?.records.every(record => rows.some(row => row.id === record.id && !blockedReason(row)));

                async function confirmDelete() {
                    if (!confirmation || !remove || busy || !canConfirm) return;

                    const ids = confirmation.records.map(record => record.id);
                    const selection = confirmation.bulk ? { ids } : { id: ids[0] };
                    setDeleting(true);
                    setDeleteFailed(false);
                    try {
                        await remove(selection);
                        const lastPage = Math.max(1, Math.ceil((total - ids.length) / limit));
                        if (view === 'table' && page > lastPage) setPage(lastPage);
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

                function managementActions(row: Row, compact = false) {
                    const label = rowLabel(row);
                    return (
                        <Flex gap={4} align="center" wrap>
                            {viewTo && <Tooltip title="View details">
                                <Link to={viewTo(row)} style={styles.actionLink} aria-label={'View ' + label}>
                                    <Eye size={15} aria-hidden="true" />{!compact && 'View'}
                                </Link>
                            </Tooltip>}
                            {!viewTo && onView && <Tooltip title="View details">
                                <Button type="text" size="small" style={{ color: navy }} aria-label={'View ' + label}
                                    icon={<Eye size={15} aria-hidden="true" />} onClick={() => onView(row)}>{!compact && 'View'}</Button>
                            </Tooltip>}
                            {!row.deletedAt && editTo && <Tooltip title={editLabel}>
                                <Link to={editTo(row)} style={styles.actionLink} aria-label={editLabel + ' ' + label}>
                                    <Pencil size={15} aria-hidden="true" />{!compact && editLabel}
                                </Link>
                            </Tooltip>}
                            {onEdit && <Tooltip title={row.deletedAt ? 'This record is already deleted.' : editLabel}>
                                <span><Button type="text" size="small" disabled={!!row.deletedAt}
                                    style={{ color: row.deletedAt ? undefined : navy }} icon={<Pencil size={15} aria-hidden="true" />}
                                    aria-label={editLabel + ' ' + label} onClick={() => onEdit(row)}>
                                    {!compact && editLabel}
                                </Button></span>
                            </Tooltip>}
                            {!selecting && !!remove && <Tooltip title={blockedReason(row) ?? 'Delete'}>
                                <span><Button type="text" size="small" danger disabled={busy || !!blockedReason(row)}
                                    icon={<Trash2 size={15} aria-hidden="true" />} aria-label={'Delete ' + label}
                                    onClick={() => openDelete([row], false)}>
                                    {!compact && 'Delete'}
                                </Button></span>
                            </Tooltip>}
                        </Flex>
                    );
                }

                if (manage) {
                    columns.push({
                        key: 'actions', title: 'Actions', width: 148,
                        render: (_, row) => managementActions(row, true),
                    });
                } else if (rowAction) {
                    columns.push({ key: 'actions', title: '', width: 135, render: (_, row) => rowAction(row) });
                }

                const cardFields = Object.values(fields).filter(field => !!field.render).slice(1).filter(field => !field.hideOnCard);
                const totalWeight = columns.reduce((sum, column) => sum + (Number(column.width) || 140), 0);
                const columnShare = selecting ? 95 : 100;
                const fluidColumns = columns.map(column => ({
                    ...column, width: ((Number(column.width) || 140) / totalWeight * columnShare) + '%',
                }));

                return (
                    <section className="portal-collection" style={embedded ? { width: '100%', minWidth: 0 } : styles.page} aria-labelledby={uid + '-title'}>
                        <header style={{ marginBottom: 20 }}>
                            {!embedded && <div className="portal-collection-back"><PortalBackLink /></div>}
                            <div className="portal-collection-head">
                                <div className="portal-collection-heading">
                                    {embedded ? <h3 id={uid + '-title'} style={{ margin: 0, color: navy }}>{title}</h3> :
                                        <h1 id={uid + '-title'} style={styles.title}>{title}</h1>}
                                    {description && <p style={styles.muted}>{description}</p>}
                                    {manage && !onCreate && !!createUnavailable && <p style={styles.muted}>{createUnavailable}</p>}
                                </div>
                                {!embedded && manage && onCreate && (
                                    <div className="portal-collection-links">
                                        <Button type="primary" icon={<Plus size={17} />} onClick={onCreate}>Create {itemName}</Button>
                                    </div>
                                )}
                            </div>
                        </header>

                        <div className="portal-toolbar">
                            <div className="portal-toolbar-controls">
                                {!!filterFields.length && (
                                    <Button icon={<ListFilter size={17} />} aria-controls={filtersOpen ? uid + '-filters' : undefined} aria-expanded={filtersOpen}
                                        onClick={() => setFiltersOpen(open => !open)}>Filters{filterCount ? ' (' + filterCount + ')' : ''}</Button>
                                )}
                                <Flex role="group" aria-label="View layout" gap={4} wrap>
                                    <Button type={view === 'table' ? 'primary' : 'default'} aria-pressed={view === 'table'} disabled={deleting}
                                        icon={<Table2 size={16} />} onClick={() => changeView('table')}>Table</Button>
                                    <Button type={view === 'cards' ? 'primary' : 'default'} aria-pressed={view === 'cards'} disabled={deleting}
                                        icon={<LayoutGrid size={16} />} onClick={() => changeView('cards')}>Cards</Button>
                                </Flex>
                                {manage && !!remove && <Button icon={<ListChecks size={17} />} aria-pressed={selecting}
                                    onClick={() => { setSelecting(!selecting); setSelectedIds([]); }}>{selecting ? 'Exit selection' : 'Select multiple'}</Button>}
                                {manage && selecting && (
                                    <Button danger icon={<Trash2 size={17} />} disabled={busy || !selectedRows.length || selectedRows.length > 100}
                                        onClick={() => openDelete(selectedRows, true)}>Delete selected ({selectedRows.length})</Button>
                                )}
                            </div>
                            {!!sortOptions.length && <div className="portal-toolbar-sort">
                                    <label htmlFor={uid + '-sort'}>Sort by</label>
                                    <Select id={uid + '-sort'} style={{ width: 225, maxWidth: '100%', minWidth: 0 }}
                                        value={sort} onChange={changeSort} options={sortOptions} />
                            </div>}
                        </div>

                        {selecting && selectedIds.length > 100 && <Alert showIcon type="warning" message="Select no more than 100 records per delete."
                            style={{ marginBottom: 12 }} />}

                        {filtersOpen && (
                            <Card id={uid + '-filters'} style={{ ...styles.border, marginBottom: 12 }} styles={{ body: { padding: 16 } }}>
                                <div className="portal-filter-grid">
                                    {filterFields.map(([key, field]) => {
                                        const input = field.input;
                                        if (!input) return null;
                                        const id = uid + '-' + key;
                                        const value = filters[key];

                                        return (
                                            <div key={key} className={input.type === 'dateRange' ? 'portal-filter-field portal-filter-date' : 'portal-filter-field'}>
                                                <label htmlFor={id}>{field.label}</label>
                                                {input.type === 'dateRange' ? (
                                                    <DatePicker.RangePicker id={{ start: id, end: id + '-end' }} format="DD/MM/YYYY"
                                                        placeholder={['Start date', 'End date']} allowEmpty={[true, true]}
                                                        value={Array.isArray(value) ? value : null} onChange={next => changeFilter(key, next ?? undefined)}
                                                        separator={<span aria-hidden="true">–</span>} popupClassName="portal-date-range-popup" style={styles.filterControl} />
                                                ) : input.type === 'select' ? (
                                                    <Select id={id} value={typeof value === 'string' ? value : undefined} options={input.options}
                                                        onChange={next => changeFilter(key, next)} allowClear placeholder="Any" style={styles.filterControl} />
                                                ) : input.type === 'number' ? (
                                                    <InputNumber id={id} value={typeof value === 'number' ? value : null}
                                                        onChange={next => changeFilter(key, next ?? undefined)} precision={0}
                                                        min={input.min ?? 1} max={input.max ?? Number.MAX_SAFE_INTEGER} style={styles.filterControl} />
                                                ) : (
                                                    <Input id={id} value={typeof value === 'string' ? value : ''} maxLength={input.maxLength ?? 120}
                                                        style={styles.filterControl}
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

                        {view === 'table' ? <Table<Row>
                            className="portal-fluid-table" tableLayout="fixed" rowKey="id" size="middle" columns={fluidColumns}
                            dataSource={rows} loading={loading} style={styles.border}
                            sortDirections={['ascend', 'descend', 'ascend']} onChange={handleTableChange}
                            onRow={row => ({
                                style: { cursor: onOpen ? 'pointer' : undefined, background: isSelected?.(row) ? '#edf4fa' : undefined },
                                onClick: onOpen ? () => onOpen(row) : undefined,
                                tabIndex: onOpen ? 0 : undefined,
                                onKeyDown: onOpen ? event => {
                                    if (event.target === event.currentTarget && ['Enter', ' '].includes(event.key)) {
                                        event.preventDefault(); onOpen(row);
                                    }
                                } : undefined,
                            })}
                            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={failed ? 'The list could not be loaded.' : 'No ' + itemPlural + ' found.'} /> }}
                            pagination={{
                                current: page, pageSize: limit, total, showSizeChanger: true, pageSizeOptions: [10, 20, 50],
                                showTotal: count => count + ' ' + (count === 1 ? itemName : itemPlural),
                            }}
                            rowSelection={selecting ? {
                                columnWidth: '5%',
                                selectedRowKeys: selectedRows.map(row => row.id), onChange: setSelectedIds,
                                getCheckboxProps: row => ({ disabled: busy || !!blockedReason(row), title: blockedReason(row) }),
                            } : undefined}
                        /> : <>
                            <div className="portal-card-grid">
                                {rows.map(row => (
                                    <Card key={row.id} hoverable={!!onOpen} size="small" role={onOpen ? 'button' : undefined}
                                        styles={{ body: { display: 'flex', flexDirection: 'column', height: '100%' } }}
                                        aria-label={onOpen ? rowLabel(row) : undefined} tabIndex={onOpen ? 0 : undefined}
                                        onClick={onOpen ? () => onOpen(row) : undefined}
                                        onKeyDown={onOpen ? event => {
                                            if (event.target === event.currentTarget && ['Enter', ' '].includes(event.key)) {
                                                event.preventDefault(); onOpen(row);
                                            }
                                        } : undefined}
                                        style={{
                                            ...styles.border, ...styles.card, maxWidth: desktop ? 320 : undefined,
                                            background: isSelected?.(row) || selectedIds.includes(row.id) ? '#edf4fa' : undefined,
                                        }}>
                                        <Flex align="start" justify="space-between" gap={8}>
                                            <h3 className="portal-card-title" title={rowLabel(row)} style={{ color: navy, flex: 1, margin: '2px 0 10px' }}>
                                                {clipPortalText(rowLabel(row), 100)}
                                            </h3>
                                            {cardLead?.(row)}
                                            {selecting && <Checkbox aria-label={'Select ' + rowLabel(row)} checked={selectedIds.includes(row.id)}
                                                disabled={busy || !!blockedReason(row)} onChange={event => {
                                                    const checked = event.target.checked;
                                                    setSelectedIds(previous => checked ? [...previous, row.id] : previous.filter(id => id !== row.id));
                                                }} />}
                                        </Flex>
                                        {!!cardDescription && <div className="portal-card-description" style={{ marginBottom: 10 }}>{cardDescription(row)}</div>}
                                        <PortalCardDetails row={row} fields={cardFields} />
                                        {(manage || rowAction) && <div className="portal-card-actions">{manage ? managementActions(row) : rowAction?.(row)}</div>}
                                    </Card>
                                ))}
                            </div>
                            {!rows.length && !loading && !failed && <Empty description={'No ' + itemPlural + ' found.'} />}
                            <MoreCards count={rows.length} total={total} label={itemPlural} loading={loading} failed={failed}
                                hasMore={hasMore} loadMore={filtersPending ? undefined : loadMore} />
                        </>}

                        <Modal centered className="portal-dialog portal-confirmation" open={!!confirmation}
                            title={confirmation?.bulk ? 'Delete selected ' + itemPlural + '?' : 'Delete this ' + itemName + '?'}
                            okText={confirmation?.bulk ? 'Delete ' + confirmation.records.length + ' selected' : 'Delete'}
                            okButtonProps={{ danger: true, disabled: busy || !canConfirm }}
                            onOk={() => void confirmDelete()} confirmLoading={deleting} maskClosable={false}
                            cancelButtonProps={{ disabled: deleting }} closable={!deleting} keyboard={!deleting}
                            onCancel={() => { if (!deleting) setConfirmation(null); }}>
                            <p>These records will be removed from the active list. This is not a permanent delete.</p>
                            <ul className="portal-scroll-surface" tabIndex={0} aria-label="Records selected for deletion"
                                style={{ maxHeight: '35vh', overflowY: 'auto', padding: 0, listStyle: 'none' }}>
                                {confirmation?.records.map(record => <li key={record.id}>{record.label}</li>)}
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
