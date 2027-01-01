/** 화면 언어를 한국어·영어로 바꾸는 선택. */
import { Button } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { changeLanguage } from "../i18n";

const LanguageSwitch = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.language === "en" ? "en" : "ko";

  return (
    <div className="d-flex align-items-center gap-1" role="group" aria-label = {t("app.language")}>
      <Button
        type="button"
        size="sm"
        variant = {language === "ko" ? "secondary" : "outline-secondary"}
        onClick = {() => changeLanguage("ko")}
      >
        {t("app.korean")}
      </Button>
      <Button
        type="button"
        size="sm"
        variant = {language === "en" ? "secondary" : "outline-secondary"}
        onClick = {() => changeLanguage("en")}
      >
        {t("app.english")}
      </Button>
    </div>
  );
};

export default LanguageSwitch;
