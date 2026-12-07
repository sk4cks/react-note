import { Button, Container, Form } from "react-bootstrap";

const PROVIDER_LABEL = {
  LOCAL: "로컬",
  GOOGLE: "Google",
  KAKAO: "Kakao",
  NAVER: "Naver",
};

/** 내 계정 정보, 프로필 사진, 로컬 비밀번호 변경, 탈퇴. */
const Account = ({
  account, // 아이디·메일·로그인 방식
  profileImage, // 프로필 사진 data URL
  handlePhotoChange, // 사진 파일 선택
  handleRemovePhoto, // 프로필 사진 삭제 표시
  currentPassword, // 현재 비밀번호
  setCurrentPassword, // 현재 비밀번호 수정
  newPassword, // 새 비밀번호
  setNewPassword, // 새 비밀번호 수정
  confirmPassword, // 새 비밀번호 확인
  setConfirmPassword, // 확인 수정
  isSaving, // 저장 요청 중
  handleSave, // 사진·비밀번호 저장
  isWithdrawing, // 탈퇴 요청 중
  handleWithdraw, // 계정과 메일함 탈퇴
}) => {
  const isLocal = account?.authProvider === "LOCAL";

  return (
    <Container className="account-page">

      <h2>내 계정</h2>

      <Form
        className="account-form"
        onSubmit = {(e) => {
          e.preventDefault();
          if (!isSaving) {
            handleSave();
          }
        }}
      >

        {/* 프로필 */}
        <section className="account-card">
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
            </div>
          </div>
        </section>

        {/* 비밀번호 */}
        {isLocal && (
          <section className="account-card">
            <h3>비밀번호 변경</h3>
            <Form.Group className="account-password">
              <Form.Label>현재 비밀번호</Form.Label>
              <Form.Control
                type="password"
                value = {currentPassword}
                onChange = {(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
            </Form.Group>
            <Form.Group className="account-password">
              <Form.Label>새 비밀번호</Form.Label>
              <Form.Control
                type="password"
                value = {newPassword}
                onChange = {(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
              <Form.Text className="text-muted">
                8자 이상, 영문·숫자·특수문자 포함
              </Form.Text>
            </Form.Group>
            <Form.Group className="account-password">
              <Form.Label>새 비밀번호 확인</Form.Label>
              <Form.Control
                type="password"
                value = {confirmPassword}
                onChange = {(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </Form.Group>
          </section>
        )}

        <div className="account-actions">
          <Button type="submit" variant="primary" disabled = {isSaving}>
            {isSaving ? "저장 중…" : "저장"}
          </Button>
        </div>
      </Form>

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
    </Container>
  );
};

export default Account;
