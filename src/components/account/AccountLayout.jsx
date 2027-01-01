/** 계정정보 왼쪽 메뉴. 로그인 > 프로필 > 계정정보. */
import { Outlet } from "react-router-dom";
import { Container } from "react-bootstrap";
import { useTranslation } from "react-i18next";

/** 내 계정 왼쪽 메뉴와 오른쪽 내용. */
const AccountLayout = ({
  pathname, // 지금 열린 계정 메뉴
  isLocal, // 로컬 계정이면 비밀번호 메뉴 표시
  onProfile, // 프로필 이동
  onPassword, // 비밀번호 이동
  onSignatures, // 서명 이동
}) => {
  const { t } = useTranslation();

  return (
    <Container className="account-page">

      <h2>{t("account.title")}</h2>
      <div className="account-layout">

        {/* 왼쪽 메뉴 */}
        <nav className="account-menu">
          <button
            type="button"
            className = {pathname === "/account" ? "account-menu-item account-menu-item-active" : "account-menu-item"}
            onClick = {onProfile}
          >
            {t("account.profile")}
          </button>
          {isLocal && (
            <button
              type="button"
              className = {pathname === "/account/password" ? "account-menu-item account-menu-item-active" : "account-menu-item"}
              onClick = {onPassword}
            >
              {t("account.password")}
            </button>
          )}
          <button
            type="button"
            className = {pathname === "/account/signatures" ? "account-menu-item account-menu-item-active" : "account-menu-item"}
            onClick = {onSignatures}
          >
            {t("account.signatures")}
          </button>
        </nav>

        {/* 오른쪽 내용 */}
        <div className="account-body">
          <Outlet />
        </div>
      </div>
    </Container>
  );
};

export default AccountLayout;
