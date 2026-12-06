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
    <Container style = {{ maxWidth: "480px", marginTop: "40px" }}>

      <h2>내 계정</h2>

      {/* 프로필 사진 */}
      <div className="d-flex align-items-center gap-3 mt-4">
        {profileImage ? (
          <img
            src = {profileImage}
            alt=""
            className="rounded-circle"
            style = {{ width: 72, height: 72, objectFit: "cover" }}
          />
        ) : (
          <span
            className="rounded-circle bg-secondary text-white d-inline-flex align-items-center justify-content-center"
            style = {{ width: 72, height: 72, fontSize: 28 }}
          >
            {(account?.userId || "?").slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <Form.Label htmlFor="profile-image">프로필 사진</Form.Label>
          <Form.Control
            id="profile-image"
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

      {/* 계정 */}
      <dl className="mt-4">
        <dt>아이디</dt>
        <dd>{account?.userId}</dd>
        <dt className="mt-3">메일 주소</dt>
        <dd>{account?.mailAddress}</dd>
        <dt className="mt-3">로그인</dt>
        <dd>{PROVIDER_LABEL[account?.authProvider] ?? account?.authProvider}</dd>
      </dl>

      {/* 저장 */}
      <Form
        className="mt-4"
        onSubmit = {(e) => {
          e.preventDefault();
          if (!isSaving) {
            handleSave();
          }
        }}
      >
        {isLocal && (
          <div>
            <h3 className="h5">비밀번호 변경</h3>
            <Form.Group className="mb-3">
              <Form.Label>현재 비밀번호</Form.Label>
              <Form.Control
                type="password"
                value = {currentPassword}
                onChange = {(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>새 비밀번호</Form.Label>
              <Form.Control
                type="password"
                value = {newPassword}
                onChange = {(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>새 비밀번호 확인</Form.Label>
              <Form.Control
                type="password"
                value = {confirmPassword}
                onChange = {(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </Form.Group>
          </div>
        )}
        <Button type="submit" variant="primary" disabled = {isSaving}>
          {isSaving ? "저장 중…" : "저장"}
        </Button>
      </Form>

      {/* 탈퇴 */}
      <hr className="my-4" />
      <h3 className="h5">탈퇴</h3>
      <p className="text-muted small">
        탈퇴하면 계정과 메일함이 삭제됩니다.
      </p>
      <Button
        type="button"
        variant="outline-danger"
        disabled = {isWithdrawing}
        onClick = {handleWithdraw}
      >
        {isWithdrawing ? "탈퇴 중…" : "탈퇴"}
      </Button>
    </Container>
  );
};

export default Account;
