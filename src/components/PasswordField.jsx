/** 비밀번호 입력과 보기 아이콘. */
import { useState } from "react";
import { Form, InputGroup } from "react-bootstrap";
import { useTranslation } from "react-i18next";

/** 가려진 비밀번호를 보는 눈 아이콘. */
const EyeIcon = () => {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12 5c-5 0-9.27 3.11-11 7 1.73 3.89 6 7 11 7s9.27-3.11 11-7c-1.73-3.89-6-7-11-7zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"
      />
    </svg>
  );
};

/** 보이는 비밀번호를 다시 가리는 눈 아이콘. */
const EyeOffIcon = () => {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12 6.5c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-3.89-6-7-11-7-1.4 0-2.74.25-3.98.7l2.16 2.16c.57-.23 1.18-.36 1.83-.36zM2.71 3.16 1.39 4.48l2.41 2.41C2.45 8.18 1.36 9.97 1 12c1.73 3.89 6 7 11 7 1.52 0 2.98-.29 4.32-.82l3.42 3.42 1.32-1.32L2.71 3.16zM12 17c-2.76 0-5-2.24-5-5 0-.77.18-1.5.49-2.14l1.57 1.57c-.03.18-.06.37-.06.57a3 3 0 0 0 3 3c.2 0 .39-.03.57-.06l1.57 1.57c-.64.31-1.37.49-2.14.49zm2.97-5.33-2.64-2.64c.1-.01.19-.03.29-.03a3 3 0 0 1 3 3c0 .1-.02.19-.03.29z"
      />
    </svg>
  );
};

/** 비밀번호 입력. 포커스 중이고 값이 있으면 옆 아이콘으로 입력값 표시. */
const PasswordField = ({
  value, // 입력값
  onChange, // 입력 수정
  placeholder, // 안내 문구
  autoComplete, // 브라우저 자동완성
  disabled, // 입력 잠금
}) => {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const showToggle = focused && Boolean(value);

  return (
    <InputGroup className = {showToggle ? "password-field password-field-open" : "password-field"}>
      <Form.Control
        type = {visible && value ? "text" : "password"}
        value = {value}
        onChange = {(e) => {
          if (!e.target.value) {
            setVisible(false);
          }

          onChange(e);
        }}
        onFocus = {() => setFocused(true)}
        onBlur = {() => {
          setFocused(false);
          setVisible(false);
        }}
        placeholder = {placeholder}
        autoComplete = {autoComplete}
        disabled = {disabled}
      />
      {showToggle && (
        <button
          type="button"
          className="password-field-toggle"
          aria-label = {visible ? t("password.hide") : t("password.show")}
          aria-pressed = {visible}
          disabled = {disabled}
          onMouseDown = {(e) => e.preventDefault()}
          onClick = {() => setVisible((prev) => !prev)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      )}
    </InputGroup>
  );
};

export default PasswordField;
