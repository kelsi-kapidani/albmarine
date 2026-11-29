import { configureStore } from '@reduxjs/toolkit';
import { api } from './slices/api';
import { setupListeners } from '@reduxjs/toolkit/query';

export const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: getDefaultMiddleware => getDefaultMiddleware().concat(api.middleware),
    devTools: false,
});

setupListeners(store.dispatch);