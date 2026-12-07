/** 가입·변경 비밀번호. 8자 이상 100자 이하, 영문·숫자·특수문자 포함. */
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d\s]).{8,100}$/;

const passwordRuleMessage =
  "비밀번호는 8자 이상 100자 이하이며 영문, 숫자, 특수문자를 포함해야 합니다.";

const isPasswordAllowed = (password) => PASSWORD_RULE.test(password);

export { isPasswordAllowed, passwordRuleMessage };
