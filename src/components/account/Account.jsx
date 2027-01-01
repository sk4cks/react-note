/** 계정 프로필 사진, 아이디, 메일, 탈퇴. */
import { Button, Form } from "react-bootstrap";
import { useTranslation } from "react-i18next";

/** 프로필 사진, 아이디, 메일, 탈퇴. */
const Account = ({
  account, // 아이디·메일·로그인 방식
  profileImage, // 프로필 사진 data URL
  handlePhotoChange, // 사진 파일 선택
  handleRemovePhoto, // 프로필 사진 삭제 표시
  isSaving, // 저장 요청 중
  handleSave, // 사진 저장
  isWithdrawing, // 탈퇴 요청 중
  handleWithdraw, // 계정과 메일함 탈퇴
}) => {
  const { t } = useTranslation();
  const providerLabel = {
    LOCAL: t("account.local"),
    GOOGLE: "Google",
    KAKAO: "Kakao",
    NAVER: "Naver",
  };

  return (
    <div className="account-form">

      {/* 프로필 */}
      <section className="account-card">
        <h3>{t("account.profile")}</h3>
        <div className="account-profile">
          <div className="account-avatar-wrap">
            {profileImage ? (
              <img
                src = {profileImage}
                alt=""
                className="account-avatar"
              />
            ) : (
              <span className="account-avatar account-avatar-fallback">
                {(account?.userId || "?").slice(0, 1).toUpperCase()}
              </span>
            )}
            {profileImage && (
              <button
                type="button"
                className="account-avatar-remove"
                aria-label = {t("account.removePhoto")}
                disabled = {isSaving}
                onClick = {handleRemovePhoto}
              >
                ×
              </button>
            )}
          </div>
          <div className="account-profile-text">
            <div className="account-profile-id">{account?.userId}</div>
            <div className="account-profile-mail">{account?.mailAddress}</div>
            <div className="account-profile-provider">
              {providerLabel[account?.authProvider] ?? account?.authProvider}
            </div>
          </div>
        </div>
        <div className="account-profile-actions">
          <Button
            as="label"
            htmlFor="profile-image"
            variant="outline-secondary"
            size="sm"
            className="account-photo-button"
            disabled = {isSaving}
          >
            {t("account.changePhoto")}
          </Button>
          <Form.Control
            id="profile-image"
            className="d-none"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled = {isSaving}
            onChange = {(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";

              if (file) {
                handlePhotoChange(file);
              }
            }}
          />
          <Button type="button" variant="primary" disabled = {isSaving} onClick = {handleSave}>
            {isSaving ? t("common.saving") : t("common.save")}
          </Button>
        </div>
      </section>

      {/* 탈퇴 */}
      <section className="account-card account-withdraw">
        <h3>{t("account.withdraw")}</h3>
        <p>{t("account.withdrawHint")}</p>
        <Button
          type="button"
          variant="outline-danger"
          size="sm"
          disabled = {isWithdrawing}
          onClick = {handleWithdraw}
        >
          {isWithdrawing ? t("account.withdrawing") : t("account.withdraw")}
        </Button>
      </section>
    </div>
  );
};

export default Account;
