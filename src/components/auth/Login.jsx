import { Button, Form, Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PasswordField from "../PasswordField";
import LanguageSwitch from "../LanguageSwitch";

const SNS_PROVIDERS = [
  { id: "google", labelKey: "login.google", enabled: true },
  { id: "kakao", labelKey: "login.kakao", enabled: true },
  { id: "naver", labelKey: "login.naver", enabled: true },
];

/** 로컬·SNS 로그인 폼. */
const LoginForm = ({
  userInfo, // 아이디·비밀번호
  setUserInfo, // 입력 수정
  handleLogin, // 로컬 로그인
  onSnsLogin, // SNS 로그인 시작
  isSubmitting, // 로그인 요청 중
}) => {
  const { t } = useTranslation();

  return (
    <Container style = {{ maxWidth: "400px", marginTop: "50px" }}>

      {/* 언어와 제목 */}
      <div className="d-flex justify-content-end mb-3">
        <LanguageSwitch />
      </div>
      <h2>{t("login.title")}</h2>

      {/* 아이디·비밀번호 */}
      <Form
        onSubmit = {(e) => {
          e.preventDefault();
          if (!isSubmitting) {
            handleLogin();
          }
        }}
      >

        {/* 아이디 */}
        <Form.Group className="mb-3 row">
          <Form.Label column sm = {3}>
            {t("login.userId")}
          </Form.Label>
          <div className="col-sm-9">
            <Form.Control
              type="text"
              value = {userInfo.userId}
              onChange = {(e) =>
                setUserInfo((prev) => ({ ...prev, userId: e.target.value }))
              }
              placeholder = {t("login.idPlaceholder")}
              autoComplete="username"
            />
          </div>
        </Form.Group>

        {/* 비밀번호 */}
        <Form.Group className="mb-3 row">
          <Form.Label column sm = {3}>
            {t("login.password")}
          </Form.Label>
          <div className="col-sm-9">
            <PasswordField
              value = {userInfo.password}
              onChange = {(e) =>
                setUserInfo((prev) => ({ ...prev, password: e.target.value }))
              }
              placeholder = {t("login.passwordPlaceholder")}
              autoComplete="current-password"
            />
          </div>
        </Form.Group>

        {/* 로그인 */}
        <Button
          type="submit"
          variant="primary"
          className="w-100"
          disabled = {isSubmitting}
        >
          {isSubmitting ? t("login.signingIn") : t("login.title")}
        </Button>
      </Form>

      {/* 회원가입 안내 */}
      <p className="text-center mt-3 small">
        {t("login.noAccount")} <Link to="/register">{t("login.register")}</Link>
      </p>

      {/* SNS 로그인 */}
      <hr className="my-4" />

      <p className="text-muted small text-center mb-3">{t("login.sns")}</p>
      <div className="d-grid gap-2">
        {SNS_PROVIDERS.map(({ id, labelKey, enabled }) => (
          <Button
            key = {id}
            type="button"
            variant="outline-secondary"
            disabled = {!enabled}
            onClick = {() => onSnsLogin(id)}
          >
            {t(labelKey)}
            {!enabled && ` ${t("login.comingSoon")}`}
          </Button>
        ))}
      </div>
    </Container>
  );
};

export default LoginForm;
