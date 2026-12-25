/** 계정 서명 목록과 편집. 로그인 > 프로필 > 계정정보 > 서명. */
import { Button, Form } from "react-bootstrap";
import SignatureEditor from "./SignatureEditor";

/** 서명 목록, 사용 선택, 서명 편집. */
const AccountSignatures = ({
  signatures, // 서명 목록
  editingKey, // 편집 중인 서명
  isSaving, // 저장 요청 중
  handleAddSignature, // 서명 추가
  handleRemoveSignature, // 편집 중인 서명 삭제
  handleSelectSignature, // 편집할 서명 선택
  handleActiveSignature, // 사용할 서명 지정
  handleSignatureName, // 서명 이름 수정
  handleSignatureBody, // 서명 본문 수정
  handleSave, // 서명 목록 저장
}) => {
  const editing = signatures.find((item) => item.key === editingKey);

  return (
    <div className="account-form">

      {/* 서명 목록 */}
      <section className="account-card">
        <h3>서명</h3>
        <div className="account-signature-list">
          {signatures.map((item) => (
            <div
              key = {item.key}
              className = {item.key === editingKey
                ? "account-signature-item account-signature-item-selected"
                : "account-signature-item"}
            >
              <input
                type="radio"
                name="active-signature"
                checked = {item.active}
                disabled = {isSaving}
                aria-label = {`${item.name || "서명"} 사용`}
                onChange = {() => handleActiveSignature(item.key)}
              />
              <button
                type="button"
                className="account-signature-name"
                disabled = {isSaving}
                onClick = {() => handleSelectSignature(item.key)}
              >
                {item.name || "이름 없음"}
              </button>
            </div>
          ))}
          <label className="account-signature-item">
            <input
              type="radio"
              name="active-signature"
              checked = {!signatures.some((item) => item.active)}
              disabled = {isSaving}
              onChange = {() => handleActiveSignature(null)}
            />
            사용 안 함
          </label>
        </div>

        {/* 서명 편집 */}
        <div className="account-signature-toolbar">
          <Button
            type="button"
            variant="outline-secondary"
            size="sm"
            disabled = {isSaving}
            onClick = {handleAddSignature}
          >
            서명 추가
          </Button>
          {editingKey && (
            <Button
              type="button"
              variant="outline-danger"
              size="sm"
              disabled = {isSaving}
              onClick = {() => handleRemoveSignature(editingKey)}
            >
              이 서명 삭제
            </Button>
          )}
        </div>
        {editing && (
          <>
            <Form.Control
              className="account-signature-title"
              value = {editing.name}
              disabled = {isSaving}
              maxLength = {40}
              placeholder="서명 이름"
              onChange = {(e) => handleSignatureName(editing.key, e.target.value)}
            />
            <SignatureEditor
              value = {editing.body}
              disabled = {isSaving}
              onChange = {(html) => handleSignatureBody(editing.key, html)}
            />
          </>
        )}
        <Form.Text className="text-muted">
          사용으로 고른 서명이 새 메일과 답장 아래에 들어갑니다.
        </Form.Text>
      </section>

      {/* 저장 */}
      <div className="account-actions">
        <Button type="button" variant="primary" disabled = {isSaving} onClick = {handleSave}>
          {isSaving ? "저장 중…" : "저장"}
        </Button>
      </div>
    </div>
  );
};

export default AccountSignatures;
