/** 계정 서명 목록과 편집. 로그인 > 프로필 > 계정정보 > 서명. */
import { Button, Form } from "react-bootstrap";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  const editing = signatures.find((item) => item.key === editingKey);

  return (
    <div className="account-form">

      {/* 서명 목록 */}
      <section className="account-card">
        <h3>{t("account.signatures")}</h3>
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
                aria-label = {t("account.signatureUse", { name: item.name || t("signature.defaultName") })}
                onChange = {() => handleActiveSignature(item.key)}
              />
              <button
                type="button"
                className="account-signature-name"
                disabled = {isSaving}
                onClick = {() => handleSelectSignature(item.key)}
              >
                {item.name || t("account.unnamed")}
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
            {t("account.noSignature")}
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
            {t("account.addSignature")}
          </Button>
          {editingKey && (
            <Button
              type="button"
              variant="outline-danger"
              size="sm"
              disabled = {isSaving}
              onClick = {() => handleRemoveSignature(editingKey)}
            >
              {t("account.deleteSignature")}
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
              placeholder = {t("account.signatureName")}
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
          {t("account.signatureHint")}
        </Form.Text>
      </section>

      {/* 저장 */}
      <div className="account-actions">
        <Button type="button" variant="primary" disabled = {isSaving} onClick = {handleSave}>
          {isSaving ? t("common.saving") : t("common.save")}
        </Button>
      </div>
    </div>
  );
};

export default AccountSignatures;
