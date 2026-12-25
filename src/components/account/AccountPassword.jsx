/** 계정 비밀번호 변경. 로그인 > 프로필 > 계정정보 > 비밀번호. */
import { Button, Form } from "react-bootstrap";
import PasswordField from "../PasswordField";

/** 로컬 계정 비밀번호 변경. */
const AccountPassword = ({
  currentPassword, // 현재 비밀번호
  setCurrentPassword, // 현재 비밀번호 수정
  newPassword, // 새 비밀번호
  setNewPassword, // 새 비밀번호 수정
  confirmPassword, // 새 비밀번호 확인
  setConfirmPassword, // 확인 수정
  isSaving, // 저장 요청 중
  handleSave, // 비밀번호 저장
}) => {
  return (
    <Form
      className="account-form"
      onSubmit = {(e) => {
        e.preventDefault();
        if (!isSaving) {
          handleSave();
        }
      }}
    >

      {/* 비밀번호 */}
      <section className="account-card">
        <h3>비밀번호 변경</h3>
        <Form.Group className="account-password">
          <Form.Label>현재 비밀번호</Form.Label>
          <PasswordField
            value = {currentPassword}
            onChange = {(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
            disabled = {isSaving}
          />
        </Form.Group>
        <Form.Group className="account-password">
          <Form.Label>새 비밀번호</Form.Label>
          <PasswordField
            value = {newPassword}
            onChange = {(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            disabled = {isSaving}
          />
          <Form.Text className="text-muted">
            8자 이상, 영문·숫자·특수문자 포함
          </Form.Text>
        </Form.Group>
        <Form.Group className="account-password">
          <Form.Label>새 비밀번호 확인</Form.Label>
          <PasswordField
            value = {confirmPassword}
            onChange = {(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            disabled = {isSaving}
          />
        </Form.Group>
      </section>
      <div className="account-actions">
        <Button type="submit" variant="primary" disabled = {isSaving}>
          {isSaving ? "저장 중…" : "저장"}
        </Button>
      </div>
    </Form>
  );
};

export default AccountPassword;
