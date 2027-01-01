import { useEffect, useState } from "react";
import { Container, Nav, Navbar, Button } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import LanguageSwitch from "../LanguageSwitch";

/** 상단 Note Mail / Mail / 프로필 메뉴. */
const NavigationBar = ({
  navigate, // 상단 메뉴 이동
  handleAuth, // 로그인 화면 또는 로그아웃
  isLoggedIn, // 로그인 여부
  userId, // 사진이 없을 때 보일 첫 글자
  profileImage, // 프로필 사진 data URL
}) => {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const initial = (userId || "?").slice(0, 1).toUpperCase();

  /** 메뉴가 열린 동안 바깥 클릭으로 닫기. */
  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const close = () => setMenuOpen(false);
    document.addEventListener("click", close);

    return () => document.removeEventListener("click", close);
  }, [menuOpen]);

  return (
    <Navbar bg="light" variant="light">
      <Container>

        {/* 브랜드 */}
        <Navbar.Brand onClick = {() => navigate("/")}>Note Mail</Navbar.Brand>

        {/* 메뉴 */}
        <Nav className="me-auto">
          {isLoggedIn && (
            <Nav.Link onClick = {() => navigate("/mail")}>{t("nav.mail")}</Nav.Link>
          )}
        </Nav>

        {/* 언어 */}
        <div className="me-3">
          <LanguageSwitch />
        </div>

        {/* 로그인 또는 프로필 */}
        {isLoggedIn ? (
          <div className="position-relative">
            <button
              type="button"
              className="btn p-0 border-0 rounded-circle"
              aria-label = {t("nav.accountMenu")}
              onClick = {(e) => {
                e.stopPropagation();
                setMenuOpen((open) => !open);
              }}
            >
              {profileImage ? (
                <img
                  src = {profileImage}
                  alt=""
                  className="rounded-circle"
                  style = {{ width: 36, height: 36, objectFit: "cover" }}
                />
              ) : (
                <span
                  className="rounded-circle bg-secondary text-white d-inline-flex align-items-center justify-content-center"
                  style = {{ width: 36, height: 36 }}
                >
                  {initial}
                </span>
              )}
            </button>
            {menuOpen && (
              <div
                className="position-absolute end-0 mt-2 bg-white border rounded shadow-sm py-1"
                style = {{ minWidth: 140, zIndex: 20 }}
              >
                <button
                  type="button"
                  className="dropdown-item"
                  onClick = {(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    navigate("/account");
                  }}
                >
                  {t("nav.account")}
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick = {(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    handleAuth();
                  }}
                >
                  {t("nav.logout")}
                </button>
              </div>
            )}
          </div>
        ) : (
          <Button variant="outline-primary" onClick = {handleAuth}>
            {t("nav.login")}
          </Button>
        )}
      </Container>
    </Navbar>
  );
};

export default NavigationBar;
