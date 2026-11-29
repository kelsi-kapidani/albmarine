import { api } from './api';

export type ProfileChanges = {
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
};

type PasswordChange = {
    oldPassword: string;
    newPassword: string;
};

const profileAPI = api.injectEndpoints({
    endpoints: builder => ({
        updateMyProfile: builder.mutation<void, { userId: number; changes: ProfileChanges }>({
            query: ({ userId, changes }) => ({ url: 'users/' + userId + '/profile', method: 'PATCH', body: changes }),
            invalidatesTags: (_result, error) => !error || error.status === 401 ? ['Session'] : [],
        }),
        changeMyPassword: builder.mutation<void, PasswordChange>({
            query: body => ({ url: 'auth/password', method: 'PATCH', body }),
            invalidatesTags: (_result, error) => !error || error.status === 401 ? ['Session'] : [],
        }),
    }),
});

export const { useUpdateMyProfileMutation, useChangeMyPasswordMutation } = profileAPI;
