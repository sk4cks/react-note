/** 없는 주소(404). */
import { Container, Button } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import LanguageSwitch from "../LanguageSwitch";

const NotFound = ({
  onHome, // 홈으로
}) => {
  const { t } = useTranslation();

  return (
    <Container style = {{ textAlign: "center", marginTop: "100px" }}>

      {/* 언어와 없는 주소 */}
      <div className="d-flex justify-content-end mb-3">
        <LanguageSwitch />
      </div>
      <h1>404</h1>
      <h3>{t("notFound.title")}</h3>
      <p>{t("notFound.body")}</p>
      <Button onClick = {onHome} variant="primary">
        {t("notFound.home")}
      </Button>
    </Container>
  );
};

export default NotFound;
