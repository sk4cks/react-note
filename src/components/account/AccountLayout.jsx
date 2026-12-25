/** 계정정보 왼쪽 메뉴. 로그인 > 프로필 > 계정정보. */
import { Outlet } from "react-router-dom";
import { Container } from "react-bootstrap";

/** 내 계정 왼쪽 메뉴와 오른쪽 내용. */
const AccountLayout = ({
  pathname, // 지금 열린 계정 메뉴
  isLocal, // 로컬 계정이면 비밀번호 메뉴 표시
  onProfile, // 프로필 이동
  onPassword, // 비밀번호 이동
  onSignatures, // 서명 이동
}) => {
  return (
    <Container className="account-page">

      <h2>내 계정</h2>
      <div className="account-layout">

        {/* 왼쪽 메뉴 */}
        <nav className="account-menu">
          <button
            type="button"
            className = {pathname === "/account" ? "account-menu-item account-menu-item-active" : "account-menu-item"}
            onClick = {onProfile}
          >
            프로필
          </button>
          {isLocal && (
            <button
              type="button"
              className = {pathname === "/account/password" ? "account-menu-item account-menu-item-active" : "account-menu-item"}
              onClick = {onPassword}
            >
              비밀번호
            </button>
          )}
          <button
            type="button"
            className = {pathname === "/account/signatures" ? "account-menu-item account-menu-item-active" : "account-menu-item"}
            onClick = {onSignatures}
          >
            서명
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
