import i18n from "../i18n";

const USER_ID_PATTERN = /^[a-zA-Z0-9_]+$/; // 영문·숫자·밑줄

/** 가입·변경 비밀번호. 8자 이상 100자 이하, 영문·숫자·특수문자 포함. */
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d\s]).{8,100}$/;

/** 비밀번호 규칙 안내. */
const passwordRuleMessage = () => i18n.t("password.rule");

const isPasswordAllowed = (password) => PASSWORD_RULE.test(password);

/** 아이디 길이·문자 규칙 검사. */
const validateUserIdFormat = (userId) => {
  if (!userId) {
    alert(i18n.t("userId.required"));
    return false;
  }

  if (userId.length < 3) {
    alert(i18n.t("userId.min"));
    return false;
  }

  if (!USER_ID_PATTERN.test(userId)) {
    alert(i18n.t("userId.pattern"));
    return false;
  }

  return true;
};

export { isPasswordAllowed, passwordRuleMessage, validateUserIdFormat };
