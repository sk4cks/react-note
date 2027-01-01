import { Button, Form, Container } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import LanguageSwitch from "../LanguageSwitch";

/** SNS 첫 로그인 아이디 선택 폼. */
const OnboardingForm = ({
  userId, // 고른 아이디
  setUserId, // 아이디 수정
  handleSubmit, // 아이디 등록
  isSubmitting, // 등록 요청 중
}) => {
  const { t } = useTranslation();

  return (
    <Container style = {{ maxWidth: "400px", marginTop: "50px" }}>

      {/* 언어와 안내 */}
      <div className="d-flex justify-content-end mb-3">
        <LanguageSwitch />
      </div>
      <h2>{t("onboarding.title")}</h2>
      <p className="text-muted small">
        {t("onboarding.hint")}
        <br />
        {t("onboarding.mailHint")}
      </p>

      {/* 아이디와 시작 */}
      <Form
        onSubmit = {(e) => {
          e.preventDefault();
          if (!isSubmitting) {
            handleSubmit();
          }
        }}
      >
        <Form.Group className="mb-3">
          <Form.Label>{t("login.userId")}</Form.Label>
          <Form.Control
            type="text"
            value = {userId}
            onChange = {(e) => setUserId(e.target.value)}
            placeholder = {t("register.userIdPlaceholder")}
            autoComplete="username"
          />
        </Form.Group>

        <Button
          type="submit"
          variant="primary"
          className="w-100"
          disabled = {isSubmitting}
        >
          {isSubmitting ? t("onboarding.working") : t("onboarding.start")}
        </Button>
      </Form>
    </Container>
  );
};

export default OnboardingForm;
