import { Button, Form, Container, InputGroup } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PasswordField from "../PasswordField";
import LanguageSwitch from "../LanguageSwitch";

/** 로컬 회원가입 폼. */
const RegisterForm = ({
  userInfo, // 아이디·비밀번호·확인
  setUserInfo, // 입력 수정
  handleRegister, // 가입
  handleCheckUserId, // 아이디 중복 확인
  isSubmitting, // 가입 요청 중
  isChecking, // 중복 확인 중
  userIdCheckStatus, // idle | available | taken
}) => {
  const { t } = useTranslation();

  return (
    <Container style = {{ maxWidth: "400px", marginTop: "50px" }}>

      {/* 언어와 제목 */}
      <div className="d-flex justify-content-end mb-3">
        <LanguageSwitch />
      </div>
      <h2>{t("register.title")}</h2>
      <p className="text-muted small">
        {t("register.mailboxHint")}
      </p>

      {/* 가입 입력 */}
      <Form
        onSubmit = {(e) => {
          e.preventDefault();
          if (!isSubmitting) {
            handleRegister();
          }
        }}
      >

        {/* 아이디 */}
        <Form.Group className="mb-3 row">
          <Form.Label column sm = {3}>
            {t("login.userId")}
          </Form.Label>
          <div className="col-sm-9">
            <InputGroup>
              <Form.Control
                type="text"
                value = {userInfo.userId}
                onChange = {(e) =>
                  setUserInfo((prev) => ({ ...prev, userId: e.target.value }))
                }
                placeholder = {t("register.userIdPlaceholder")}
                autoComplete="username"
              />
              <Button
                type="button"
                variant="outline-secondary"
                onClick = {handleCheckUserId}
                disabled = {isChecking || isSubmitting}
              >
                {isChecking ? t("register.checking") : t("register.checkId")}
              </Button>
            </InputGroup>
            {userIdCheckStatus === "available" && (
              <Form.Text className="text-success">{t("register.idAvailable")}</Form.Text>
            )}
            {userIdCheckStatus === "taken" && (
              <Form.Text className="text-danger">{t("register.idTaken")}</Form.Text>
            )}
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
              placeholder = {t("register.passwordPlaceholder")}
              autoComplete="new-password"
            />
          </div>
        </Form.Group>

        {/* 비밀번호 확인 */}
        <Form.Group className="mb-3 row">
          <Form.Label column sm = {3}>
            {t("register.passwordConfirm")}
          </Form.Label>
          <div className="col-sm-9">
            <PasswordField
              value = {userInfo.passwordConfirm}
              onChange = {(e) =>
                setUserInfo((prev) => ({
                  ...prev,
                  passwordConfirm: e.target.value,
                }))
              }
              placeholder = {t("register.passwordConfirm")}
              autoComplete="new-password"
            />
          </div>
        </Form.Group>

        {/* 가입 */}
        <Button
          type="submit"
          variant="primary"
          className="w-100"
          disabled = {isSubmitting || isChecking}
        >
          {isSubmitting ? t("register.submitting") : t("register.title")}
        </Button>
      </Form>

      {/* 로그인 안내 */}
      <p className="text-center mt-3 small">
        {t("register.haveAccount")} <Link to="/login">{t("login.title")}</Link>
      </p>
    </Container>
  );
};

export default RegisterForm;
