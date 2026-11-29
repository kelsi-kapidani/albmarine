import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider} from 'react-router'
import App from './App'
import { About } from './pages/About';
import { Contact } from './pages/Contact';
import { Services } from './pages/Services';
import { Trainings } from './pages/Trainings';
import { LogIn } from "./pages/LogIn.tsx";
import {store} from "./store.ts";
import {Provider} from "react-redux";
import {Profile} from "./portal_pages/Profile.tsx";
import {AdminTests} from "./portal_pages/admin/AdminTests.tsx";
import {AdminResults} from "./portal_pages/admin/AdminResults.tsx";
import {AdminUsers} from "./portal_pages/admin/AdminUsers.tsx";
import {AdminQuestions} from "./portal_pages/admin/AdminQuestions.tsx";
import {AdminDocuments} from "./portal_pages/admin/AdminDocuments.tsx";
import {
  AdminDocumentDetails, AdminQuestionDetails, AdminResultDetails,
  AdminTestDetails,
  AdminTestEdit,
  AdminUserDetails
} from "./portal_pages/admin/AdminDetails.tsx";
import {AvailableTests} from "./portal_pages/student/AvailableTests.tsx";
import {TakeTest} from "./portal_pages/student/TakeTest.tsx";
import {StudentCertificates, StudentResults} from "./portal_pages/student/StudentRecords.tsx";
import {ReviewResult} from "./portal_pages/student/ReviewResult.tsx";
import {SignUp} from "./pages/SignUp.tsx";

const router = createBrowserRouter(
    [
      {
        path: '/',
        element: <App />,
        children: [
          { path: 'about', element: <About /> },
          { path: 'shipping_services', element: <Services /> },
          { path: 'maritime_training', element: <Trainings /> },
          { path: 'contact', element: <Contact /> },
          {
            path: 'portal',
            children: [
              { index: true, element: <Profile /> },
              { path: 'login', element: <LogIn /> },
              { path: 'signup', element: <SignUp /> },
              { path: 'tests', element: <AvailableTests /> },
              { path: 'tests/:id', element: <TakeTest /> },
              { path: 'results', element: <StudentResults /> },
              { path: 'results/:id', element: <ReviewResult /> },
              { path: 'documents', element: <StudentCertificates /> },

              {
                path: 'admin',
                children: [
                  { path: 'tests', element: <AdminTests /> },
                  { path: 'tests/:id', element: <AdminTestDetails /> },
                  { path: 'tests/:id/edit', element: <AdminTestEdit /> },

                  { path: 'users', element: <AdminUsers /> },
                  { path: 'users/:id', element: <AdminUserDetails /> },

                  { path: 'questions', element: <AdminQuestions /> },
                  { path: 'questions/:id', element: <AdminQuestionDetails /> },

                  { path: 'results', element: <AdminResults /> },
                  { path: 'results/:id', element: <AdminResultDetails /> },
                  { path: 'results/:id/review', element: <ReviewResult full /> },

                  { path: 'documents', element: <AdminDocuments /> },
                  { path: 'documents/:id', element: <AdminDocumentDetails /> },
                ],
              },
            ],
          },
        ],
      },
    ],
    { basename: import.meta.env.BASE_URL },
);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
      <Provider store={store}>
        <RouterProvider router={router}/>
      </Provider>
  </React.StrictMode>,
)
