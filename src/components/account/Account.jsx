/** 계정 프로필 사진, 아이디, 메일, 탈퇴. */
import { Button, Form } from "react-bootstrap";

const PROVIDER_LABEL = {
  LOCAL: "로컬",
  GOOGLE: "Google",
  KAKAO: "Kakao",
  NAVER: "Naver",
};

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
  return (
    <div className="account-form">

      {/* 프로필 */}
      <section className="account-card">
        <h3>프로필</h3>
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
                aria-label="사진 삭제"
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
              {PROVIDER_LABEL[account?.authProvider] ?? account?.authProvider}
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
            사진 변경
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
            {isSaving ? "저장 중…" : "저장"}
          </Button>
        </div>
      </section>

      {/* 탈퇴 */}
      <section className="account-card account-withdraw">
        <h3>탈퇴</h3>
        <p>탈퇴하면 계정과 메일함이 삭제됩니다.</p>
        <Button
          type="button"
          variant="outline-danger"
          size="sm"
          disabled = {isWithdrawing}
          onClick = {handleWithdraw}
        >
          {isWithdrawing ? "탈퇴 중…" : "탈퇴"}
        </Button>
      </section>
    </div>
  );
};

export default Account;
