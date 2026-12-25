/** 계정 프로필·비밀번호·서명. RequireAuth 아래. */
import AccountLayoutView from "../views/account/AccountLayoutView";
import AccountView from "../views/account/AccountView";
import AccountPasswordView from "../views/account/AccountPasswordView";
import AccountSignaturesView from "../views/account/AccountSignaturesView";

export const AccountRoutes = [
  {
    path: "account",
    element: <AccountLayoutView />,
    children: [
      { index: true, element: <AccountView /> },
      { path: "password", element: <AccountPasswordView /> },
      { path: "signatures", element: <AccountSignaturesView /> },
    ],
  },
];
