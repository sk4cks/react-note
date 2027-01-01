/** SNS 로그인 콜백 화면. */
import { useTranslation } from "react-i18next";
import LanguageSwitch from "../LanguageSwitch";

const OAuthCallback = ({
  error, // 교환 실패 메시지
  onBackToLogin, // 로그인 화면으로
}) => {
  const { t } = useTranslation();

  if (error) {
    return (
      <div style = {{ marginTop: "50px", textAlign: "center" }}>

        {/* 언어와 실패 */}
        <div className="d-flex justify-content-center mb-3">
          <LanguageSwitch />
        </div>
        <p>{error}</p>
        <button type="button" onClick = {onBackToLogin}>
          {t("oauth.back")}
        </button>
      </div>
    );
  }

  return (
    <div style = {{ marginTop: "50px", textAlign: "center" }}>

      {/* 언어와 진행 */}
      <div className="d-flex justify-content-center mb-3">
        <LanguageSwitch />
      </div>
      {t("oauth.signingIn")}
    </div>
  );
};

export default OAuthCallback;
