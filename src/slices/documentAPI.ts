import { api } from './api';

export type DocumentResponse = {
    id: number;
    originalName: string;
    userId: number;
    userName: string | null;
    kind: string;
    status: string;
    sizeBytes: number;
    mimeType: string;
    downloadUrl: string;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
};


type ListResponse = {
    documents: DocumentResponse[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
};
type ListParams = {
    viewerId: number; page?: number; limit?: number; sort?: string;
    userId?: number; userName?: string; kind?: string; status?: string; search?: string; includeDeleted?: boolean;
    createdFrom?: string; createdBefore?: string;
};

export const documentAPI = api.enhanceEndpoints({ addTagTypes: ['Document'] }).injectEndpoints({
    endpoints: builder => ({
        // The server limits non-admin users to their own documents.
        listDocumentsCards: builder.infiniteQuery<ListResponse, Omit<ListParams, 'page'>, number>({
            query: ({ queryArg: { viewerId: _viewerId, ...params }, pageParam }) => ({
                url: 'documents', params: { ...params, page: pageParam }, cache: 'no-store',
            }),
            infiniteQueryOptions: {
                initialPageParam: 1,
                getNextPageParam: ({ pagination }) => pagination.page < pagination.totalPages ? pagination.page + 1 : undefined,
            },
            providesTags: ['Document'],
            keepUnusedDataFor: 0,
        }),
        listDocuments: builder.query<ListResponse, ListParams>({
            query: ({ viewerId: _viewerId, ...params }) => ({ url: 'documents', params, cache: 'no-store' }),
            providesTags: ['Document'],
            keepUnusedDataFor: 0,
        }),
        getDocument: builder.query<DocumentResponse, { id: number; viewerId: number }>({
            query: ({ id }) => ({ url: 'documents/' + id, cache: 'no-store' }),
            providesTags: ['Document'],
            keepUnusedDataFor: 0,
        }),
        createDocument: builder.mutation<{ id: number }, FormData>({
            query: body => ({ url: 'documents', method: 'POST', body }),
            invalidatesTags: (_result, error) => error ? [] : ['Document'],
        }),
        updateDocument: builder.mutation<void, { id: number; body: FormData }>({
            query: ({ id, body }) => ({ url: 'documents/' + id, method: 'PATCH', body }),
            invalidatesTags: (_result, error) => error ? [] : ['Document'],
        }),
        deleteDocuments: builder.mutation<void, { id: number } | { ids: number[] }>({
            query: selection => 'ids' in selection
                ? { url: 'documents/bulk', method: 'DELETE', body: { ids: selection.ids, mode: 'soft' } }
                : { url: 'documents/' + selection.id, method: 'DELETE', params: { mode: 'soft' } },
            invalidatesTags: (_result, error) => !error ? ['Document'] : error.status === 401 ? ['Session'] : [],
        }),
    }),
});

export const {
    useListDocumentsQuery, useListDocumentsCardsInfiniteQuery, useGetDocumentQuery, useCreateDocumentMutation,
    useUpdateDocumentMutation, useDeleteDocumentsMutation,
} = documentAPI;
