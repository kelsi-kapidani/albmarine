import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const baseUrl = import.meta.env.DEV ? `${import.meta.env.BASE_URL}api/v1/` : '/api/v1/';

export const api = createApi({
    reducerPath: 'albmarineApi',
    baseQuery: fetchBaseQuery({ baseUrl, credentials: 'same-origin' }),
    tagTypes: ['Session'],
    endpoints: () => ({}),
});