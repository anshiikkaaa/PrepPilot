import { createBrowserRouter } from "react-router";
import Login from "./features/auth/pages/Login";
import Register from "./features/auth/pages/Register";
import Settings from "./features/auth/pages/Settings";
import Protected from "./features/auth/components/protected";
import Home from "./features/interview/pages/Home";
import Interview from "./features/interview/pages/Interview";
import PracticeMode from "./features/interview/pages/PracticeMode";
import CompareReports from "./features/interview/pages/CompareReports";
import SharedReport from "./features/interview/pages/SharedReport";


export const router = createBrowserRouter([
    {
        path: "/login",
        element: <Login />
    },
    {
        path: "/register",
        element: <Register />
    },
    {
        path: "/shared/:shareToken",
        element: <SharedReport />
    },
    {
        path: "/",
        element: <Protected><Home /></Protected>
    },
    {
        path: "/settings",
        element: <Protected><Settings /></Protected>
    },
    {
        path: "/compare",
        element: <Protected><CompareReports /></Protected>
    },
    {
        path: "/interview/:interviewId",
        element: <Protected><Interview /></Protected>
    },
    {
        path: "/interview/:interviewId/practice",
        element: <Protected><PracticeMode /></Protected>
    }
])
