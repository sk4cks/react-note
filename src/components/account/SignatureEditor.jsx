/** 계정 서명 편집기. 로그인 > 프로필 > 계정정보 > 서명. */
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { useTranslation } from "react-i18next";

const TOOLBAR = [
  ["bold", "italic", "underline", "strike"],
  [{ color: [] }, { background: [] }],
  [{ list: "ordered" }, { list: "bullet" }],
  ["link", "image"],
  ["clean"],
];

/** 메일 서명 편집. 글자 꾸밈·링크·사진. */
const SignatureEditor = ({
  value, // 서명 HTML
  onChange, // 서명 수정
  disabled, // 저장 중 잠금
}) => {
  const { t } = useTranslation();

  return (
    <div className="account-signature-editor">
      <ReactQuill
        theme="snow"
        value = {value}
        onChange = {onChange}
        readOnly = {disabled}
        placeholder = {t("signature.placeholder")}
        modules = {{ toolbar: TOOLBAR }}
      />
    </div>
  );
};

export default SignatureEditor;
