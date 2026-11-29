import { api } from './api';

export type QuestionType = 'alternatives' | 'openEnded';

export type QuestionResponse = {
    id: number;
    description: string;
    questionType: QuestionType;
    tag: string | null;
    alternatives: string[] | null;
    correctAlternativeIndex: number | null;
    imageUrl: string | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
};

type ListResponse = {
    questions: QuestionResponse[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
};
type ListParams = {
    viewerId: number; page?: number; limit?: number; sort?: string; filter?: string;
};

export const questionAPI = api.enhanceEndpoints({ addTagTypes: ['Question'] }).injectEndpoints({
    endpoints: builder => ({
        // This is the admin question bank. Attempt questions come from testAPI.ts.
        listQuestionsCards: builder.infiniteQuery<ListResponse, Omit<ListParams, 'page'>, number>({
            query: ({ queryArg: { viewerId: _viewerId, ...params }, pageParam }) => ({
                url: 'questions', params: { ...params, page: pageParam }, cache: 'no-store',
            }),
            infiniteQueryOptions: {
                initialPageParam: 1,
                getNextPageParam: ({ pagination }) => pagination.page < pagination.totalPages ? pagination.page + 1 : undefined,
            },
            providesTags: ['Question'],
            keepUnusedDataFor: 0,
        }),
        listQuestions: builder.query<ListResponse, ListParams>({
            query: ({ viewerId: _viewerId, ...params }) => ({ url: 'questions', params, cache: 'no-store' }),
            providesTags: ['Question'],
            keepUnusedDataFor: 0,
        }),
        getQuestion: builder.query<QuestionResponse, { id: number; viewerId: number }>({
            query: ({ id }) => ({ url: 'questions/' + id, cache: 'no-store' }),
            providesTags: ['Question'],
            keepUnusedDataFor: 0,
        }),
        createQuestion: builder.mutation<{ id: number }, FormData>({
            query: body => ({ url: 'questions', method: 'POST', body }),
            invalidatesTags: (_result, error) => error ? [] : ['Question'],
        }),
        updateQuestion: builder.mutation<void, { id: number; body: FormData }>({
            query: ({ id, body }) => ({ url: 'questions/' + id, method: 'PATCH', body }),
            invalidatesTags: (_result, error) => error ? [] : ['Question'],
        }),
        deleteQuestions: builder.mutation<void, { id: number } | { ids: number[] }>({
            query: selection => 'ids' in selection
                ? { url: 'questions/bulk', method: 'DELETE', body: { ids: selection.ids, mode: 'soft' } }
                : { url: 'questions/' + selection.id, method: 'DELETE', params: { mode: 'soft' } },
            invalidatesTags: (_result, error) => !error ? ['Question'] : error.status === 401 ? ['Session'] : [],
        }),
    }),
});

export const {
    useListQuestionsQuery, useListQuestionsCardsInfiniteQuery, useGetQuestionQuery, useCreateQuestionMutation,
    useUpdateQuestionMutation, useDeleteQuestionsMutation,
} = questionAPI;
