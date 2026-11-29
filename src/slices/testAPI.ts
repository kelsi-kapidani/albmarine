import { api } from './api';
import type { QuestionResponse, QuestionType } from './questionAPI';

type TestHeader = { id: number; name: string; description: string; type: string; timeLimitMinutes: number | null };
export type TestSelectionMode = 'fixed' | 'random';
export type AvailableTest = TestHeader & { selectionMode: TestSelectionMode; questionCount: number | null; createdAt: string };
export type TestResponse = TestHeader & {
    status: 'active' | 'incomplete' | 'archived';
    selectionMode: TestSelectionMode;
    questionsToSelect: number | null;
    questionIds: number[];
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
};

export type TestInput = Pick<TestResponse, 'name' | 'description' | 'type' | 'status' | 'selectionMode' |
    'timeLimitMinutes' | 'questionsToSelect' | 'questionIds'>;

export type TestAttempt = {
    attemptId: string;
    testId: number;
    test: Omit<TestHeader, 'id'> & { selectionMode: TestSelectionMode };
    startedAt: string;
    expiresAt: string;
    serverTime?: string;
    draftAnswers?: Record<number, number | string>;
    questions: {
        questionId: number;
        description: string;
        questionType: QuestionType;
        tag: string | null;
        alternatives: string[] | null;
        imageUrl: string | null;
    }[];
};

type ListResponse = {
    tests: TestResponse[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
};
type ListParams = {
    viewerId: number; page?: number; limit?: number; sort?: string; filter?: string;
};
type AvailableTestList = { tests: AvailableTest[]; pagination: ListResponse['pagination'] };
type AvailableTestsParams = {
    viewerId: number; page?: number; limit?: number; sort?: string; search?: string; type?: string;
    selectionMode?: string; timeLimitMinutes?: number; timing?: string; createdFrom?: string; createdBefore?: string;
};

export const testAPI = api.enhanceEndpoints({ addTagTypes: ['Test'] }).injectEndpoints({
    endpoints: builder => ({
        listTestsCards: builder.infiniteQuery<ListResponse, Omit<ListParams, 'page'>, number>({
            query: ({ queryArg: { viewerId: _viewerId, ...params }, pageParam }) => ({
                url: 'tests', params: { ...params, page: pageParam }, cache: 'no-store',
            }),
            infiniteQueryOptions: {
                initialPageParam: 1,
                getNextPageParam: ({ pagination }) => pagination.page < pagination.totalPages ? pagination.page + 1 : undefined,
            },
            providesTags: ['Test'],
            keepUnusedDataFor: 0,
        }),
        listTests: builder.query<ListResponse, ListParams>({
            query: ({ viewerId: _viewerId, ...params }) => ({ url: 'tests', params, cache: 'no-store' }),
            providesTags: ['Test'],
            keepUnusedDataFor: 0,
        }),
        getTest: builder.query<TestResponse, { id: number; viewerId: number }>({
            query: ({ id }) => ({ url: 'tests/' + id, cache: 'no-store' }),
            providesTags: ['Test'],
            keepUnusedDataFor: 0,
        }),
        getTestQuestions: builder.query<{ questions: QuestionResponse[]; unavailableQuestionIds: number[] }, { id: number; viewerId: number }>({
            query: ({ id }) => ({ url: 'tests/' + id + '/questions', cache: 'no-store' }),
            providesTags: ['Test'],
            keepUnusedDataFor: 0,
        }),
        listAvailableTestsCards: builder.infiniteQuery<AvailableTestList, Omit<AvailableTestsParams, 'page'>, number>({
            query: ({ queryArg: { viewerId: _viewerId, ...params }, pageParam }) => ({
                url: 'tests/available', params: { ...params, page: pageParam }, cache: 'no-store',
            }),
            infiniteQueryOptions: {
                initialPageParam: 1,
                getNextPageParam: ({ pagination }) => pagination.page < pagination.totalPages ? pagination.page + 1 : undefined,
            },
            providesTags: ['Test'],
            keepUnusedDataFor: 0,
        }),
        listAvailableTests: builder.query<AvailableTestList, AvailableTestsParams>({
            query: ({ viewerId: _viewerId, ...params }) => ({ url: 'tests/available', params, cache: 'no-store' }),
            providesTags: ['Test'],
            keepUnusedDataFor: 0,
        }),
        getAvailableTest: builder.query<AvailableTest, { id: number; viewerId: number }>({
            query: ({ id }) => ({ url: 'tests/available/' + id, cache: 'no-store' }),
            providesTags: ['Test'],
            keepUnusedDataFor: 0,
        }),
        startTestAttempt: builder.mutation<TestAttempt, number>({
            query: testId => ({ url: 'tests/' + testId + '/attempts', method: 'POST', cache: 'no-store' }),
        }),
        saveTestAttemptAnswer: builder.mutation<void, { testId: number; attemptId: string; questionId: number; answer: number | string | null }>({
            query: ({ testId, attemptId, questionId, answer }) => ({
                url: 'tests/' + testId + '/attempts/' + attemptId + '/answers/' + questionId, method: 'PUT', body: { answer },
            }),
        }),
        abandonTestAttempt: builder.mutation<void, { testId: number; attemptId: string }>({
            query: ({ testId, attemptId }) => ({ url: 'tests/' + testId + '/attempts/' + attemptId, method: 'DELETE' }),
        }),
        createTest: builder.mutation<{ id: number; status: TestResponse['status'] }, TestInput>({
            query: body => ({ url: 'tests', method: 'POST', body }),
            invalidatesTags: (_result, error) => error ? [] : ['Test'],
        }),
        updateTest: builder.mutation<void, { id: number; body: TestInput }>({
            query: ({ id, body }) => ({ url: 'tests/' + id, method: 'PATCH', body }),
            invalidatesTags: (_result, error) => error ? [] : ['Test'],
        }),
        deleteTests: builder.mutation<void, { id: number } | { ids: number[] }>({
            query: selection => 'ids' in selection
                ? { url: 'tests/bulk', method: 'DELETE', body: { ids: selection.ids, mode: 'soft' } }
                : { url: 'tests/' + selection.id, method: 'DELETE', params: { mode: 'soft' } },
            invalidatesTags: (_result, error) => !error ? ['Test'] : error.status === 401 ? ['Session'] : [],
        }),
    }),
});

export const {
    useListTestsQuery, useListTestsCardsInfiniteQuery, useGetTestQuery, useGetTestQuestionsQuery, useListAvailableTestsQuery,
    useListAvailableTestsCardsInfiniteQuery, useGetAvailableTestQuery, useStartTestAttemptMutation, useCreateTestMutation,
    useSaveTestAttemptAnswerMutation, useAbandonTestAttemptMutation, useUpdateTestMutation, useDeleteTestsMutation,
} = testAPI;
