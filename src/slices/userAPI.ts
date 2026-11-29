import { api } from './api';

export type UserResponse = {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string | null;
    role: 'student' | 'client' | 'supervisor' | 'admin';
    status: 'pending' | 'active' | 'suspended' | 'archived';
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;
};

type UserBasics = Pick<UserResponse, 'firstName' | 'lastName' | 'phoneNumber'>;
export type NewUser = UserBasics & { email: string; password: string };

type ListResponse = {
    users: (UserResponse & { deletedAt: string | null })[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
};
type ListParams = {
    viewerId: number; page?: number; limit?: number; sort?: string; filter?: string;
};

export const userAPI = api.enhanceEndpoints({ addTagTypes: ['User'] }).injectEndpoints({
    endpoints: builder => ({
        listUsersCards: builder.infiniteQuery<ListResponse, Omit<ListParams, 'page'>, number>({
            query: ({ queryArg: { viewerId: _viewerId, ...params }, pageParam }) => ({
                url: 'users', params: { ...params, page: pageParam }, cache: 'no-store',
            }),
            infiniteQueryOptions: {
                initialPageParam: 1,
                getNextPageParam: ({ pagination }) => pagination.page < pagination.totalPages ? pagination.page + 1 : undefined,
            },
            providesTags: ['User'],
            keepUnusedDataFor: 0,
        }),
        listUsers: builder.query<ListResponse, ListParams>({
            query: ({ viewerId: _viewerId, ...params }) => ({ url: 'users', params, cache: 'no-store' }),
            providesTags: ['User'],
            keepUnusedDataFor: 0,
        }),
        // Administrators can access other users; students can only access themselves.
        getUser: builder.query<UserResponse, { id: number; viewerId: number }>({
            query: ({ id }) => ({ url: 'users/' + id, cache: 'no-store' }),
            providesTags: ['User'],
            keepUnusedDataFor: 0,
        }),
        createAdminUser: builder.mutation<{ id: number }, NewUser>({
            query: body => ({ url: 'users', method: 'POST', body }),
            invalidatesTags: (_result, error) => error ? [] : ['User'],
        }),
        patchUserBasics: builder.mutation<void, { id: number; body: UserBasics }>({
            query: ({ id, body }) => ({ url: 'users/' + id + '/profile', method: 'PATCH', body }),
            invalidatesTags: (_result, error) => error ? [] : ['User', 'Session'],
        }),
        deleteUsers: builder.mutation<void, { id: number } | { ids: number[] }>({
            query: selection => 'ids' in selection
                ? { url: 'users/bulk', method: 'DELETE', body: { ids: selection.ids, mode: 'soft' } }
                : { url: 'users/' + selection.id, method: 'DELETE', params: { mode: 'soft' } },
            invalidatesTags: (_result, error) => !error ? ['User'] : error.status === 401 ? ['Session'] : [],
        }),
    }),
});

export const { useListUsersQuery, useListUsersCardsInfiniteQuery, useGetUserQuery, useCreateAdminUserMutation,usePatchUserBasicsMutation, useDeleteUsersMutation,
                } = userAPI;
