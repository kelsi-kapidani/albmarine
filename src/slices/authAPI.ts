import { api } from './api';
import { NewUser } from "./userAPI.ts";

type LoginRequest = { email: string; password: string };

type AuthResponse = {
    user: {
        id: number;
        firstName: string;
        lastName: string;
        email: string;
        phoneNumber: string | null;
        role: 'student' | 'client' | 'supervisor' | 'admin';
        status: 'pending' | 'active' | 'suspended' | 'archived';
        createdAt: string;
        updatedAt: string;
    };
};

const authAPI = api.injectEndpoints({
    endpoints: builder => ({
        getCurrentUser: builder.query<AuthResponse, void>({
            query: () => 'auth/me',
            providesTags: ['Session'],
        }),
        login: builder.mutation<AuthResponse, LoginRequest>({
            query: body => ({ url: 'auth/login', method: 'POST', body }),
            invalidatesTags: (_result, error) => error ? [] : ['Session'],
        }),
        logout: builder.mutation<void, void>({
            query: () => ({ url: 'auth/logout', method: 'POST' }),
        }),
        register: builder.mutation<{ id: number }, NewUser>({
            query: body => ({ url: 'auth/register', method: 'POST', body }),
        }),
    }),
});

export const { useGetCurrentUserQuery, useLoginMutation, useLogoutMutation, useRegisterMutation } = authAPI;