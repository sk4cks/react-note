/** 내 계정. 로그인 > 프로필 > 계정정보. */
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { API } from "@/api";
import AccountLayout from "../../components/account/AccountLayout";

const AccountLayoutView = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [account, setAccount] = useState(null);

  useEffect(() => {
    let cancelled = false;

    API.userAPI
      .getAccount()
      .then((response) => {
        if (!cancelled) {
          setAccount(response.data);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error(error);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AccountLayout
      pathname = {location.pathname}
      isLocal = {account?.authProvider === "LOCAL"}
      onProfile = {() => navigate("/account")}
      onPassword = {() => navigate("/account/password")}
      onSignatures = {() => navigate("/account/signatures")}
    />
  );
};

export default AccountLayoutView;
