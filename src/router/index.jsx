/** `/` 홈 분기, `/mail/*` 로그인 필요, `/login` 등 인증 화면. */
import { createBrowserRouter } from "react-router-dom";
import { MailRoutes } from "./MailRoutes";
import { AccountRoutes } from "./AccountRoutes";
import { AuthRoutes } from "./AuthRoutes";
import HomeRedirect from "./HomeRedirect";
import RequireAuth from "./RequireAuth";
import NotFoundView from "../views/errors/NotFoundView";
import Layout from "../layout/Layout";

export const router = createBrowserRouter([
  { path: "/", element: <HomeRedirect /> },
  {
    element: <Layout />,
    children: [
      {
        element: <RequireAuth />,
        children: [
          ...MailRoutes,
          ...AccountRoutes,
        ],
      },
    ],
  },
  ...AuthRoutes,
  { path: "*", element: <NotFoundView /> },
]);
