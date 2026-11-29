import { api } from './api';

export type TestResultStatus = 'pending' | 'final';

export type TestResultSummary = {
    id: number;
    userId: number;
    userName: string | null;
    testId: number;
    testName: string;
    testType: string;
    status: TestResultStatus;
    score: number | null;
    submittedAt: string | null;
    finalizedAt: string | null;
    deletedAt: string | null;
};

export type TestResultResponse = Omit<TestResultSummary, 'testName' | 'testType'> & {
    test: { name: string; description: string; type: string; selectionMode: string; timeLimitMinutes: number | null };
    createdAt: string;
    updatedAt: string;
    answers: TestAnswer[] | null;
};

export type TestAnswer = {
    id: number;
    position: number;
    questionId: number;
    question: { description: string; questionType: string; tag: string | null; alternatives: string[] | null; imageUrl: string | null };
    submittedAnswer: { selectedAlternativeIndex: number | null; textAnswer: string | null };
    evaluation: {
        correctAlternativeIndex: number | null;
        isCorrect: boolean | null;
        reviewComment: string | null;
        reviewedByUserId: number | null;
        reviewedAt: string | null;
    };
};

export type SubmittedAnswer = { questionId: number } & (
    { selectedAlternativeIndex: number; textAnswer?: never } | { textAnswer: string; selectedAlternativeIndex?: never }
);
export type SubmitTestResult = { attemptId: string } & ({ answers: SubmittedAnswer[] } | { mode: 'timeout' });
export type TestAnswerReview = { questionId: number; isCorrect: boolean | null; reviewComment?: string | null };

type ListResponse = {
    results: TestResultSummary[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
};
type ListParams = {
    viewerId: number; page?: number; limit?: number; sort?: string;
    userId?: number; testId?: number; status?: string; deletedState?: 'active' | 'deleted' | 'all';
    userName?: string; testName?: string;
    submittedFrom?: string; submittedBefore?: string; finalizedFrom?: string; finalizedBefore?: string;
};

export const testResultAPI = api.enhanceEndpoints({ addTagTypes: ['TestResult'] }).injectEndpoints({
    endpoints: builder => ({
        // The API enforces ownership for students and limits what pending results reveal.
        listTestResultsCards: builder.infiniteQuery<ListResponse, Omit<ListParams, 'page'>, number>({
            query: ({ queryArg: { viewerId: _viewerId, ...params }, pageParam }) => ({
                url: 'test-results', params: { ...params, page: pageParam }, cache: 'no-store',
            }),
            infiniteQueryOptions: {
                initialPageParam: 1,
                getNextPageParam: ({ pagination }) => pagination.page < pagination.totalPages ? pagination.page + 1 : undefined,
            },
            providesTags: ['TestResult'],
            keepUnusedDataFor: 0,
        }),
        listTestResults: builder.query<ListResponse, ListParams>({
            query: ({ viewerId: _viewerId, ...params }) => ({ url: 'test-results', params, cache: 'no-store' }),
            providesTags: ['TestResult'],
            keepUnusedDataFor: 0,
        }),
        getTestResult: builder.query<TestResultResponse, { id: number; viewerId: number }>({
            query: ({ id }) => ({ url: 'test-results/' + id, cache: 'no-store' }),
            providesTags: ['TestResult'],
            keepUnusedDataFor: 0,
        }),
        submitTestResult: builder.mutation<{ id: number; status: TestResultStatus }, SubmitTestResult>({
            query: body => ({ url: 'test-results', method: 'POST', body }),
            invalidatesTags: (_result, error) => !error ? ['TestResult'] : error.status === 401 ? ['Session'] : [],
        }),
        reviewTestResult: builder.mutation<void, { id: number; reviews: TestAnswerReview[] }>({
            query: ({ id, reviews }) => ({ url: 'test-results/' + id + '/review', method: 'PATCH', body: { reviews } }),
            invalidatesTags: (_result, error) => error ? [] : ['TestResult'],
        }),
        deleteTestResults: builder.mutation<void, { id: number } | { ids: number[] }>({
            query: selection => 'ids' in selection
                ? { url: 'test-results/bulk', method: 'DELETE', body: { ids: selection.ids, mode: 'soft' } }
                : { url: 'test-results/' + selection.id, method: 'DELETE', params: { mode: 'soft' } },
            invalidatesTags: (_result, error) => !error ? ['TestResult'] : error.status === 401 ? ['Session'] : [],
        }),
    }),
});

export const {
    useListTestResultsQuery, useListTestResultsCardsInfiniteQuery, useGetTestResultQuery, useSubmitTestResultMutation,
    useReviewTestResultMutation, useDeleteTestResultsMutation,
} = testResultAPI;
