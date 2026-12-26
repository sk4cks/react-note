const USER_ID_PATTERN = /^[a-zA-Z0-9_]+$/; // 영문·숫자·밑줄

/** 아이디 길이·문자 규칙 검사. */
export const validateUserIdFormat = (userId) => {
  if (!userId) {
    alert("아이디를 입력해 주세요.");
    return false;
  }

  if (userId.length < 3) {
    alert("아이디는 3자 이상이어야 합니다.");
    return false;
  }

  if (!USER_ID_PATTERN.test(userId)) {
    alert("아이디는 영문, 숫자, 밑줄(_)만 사용할 수 있습니다.");
    return false;
  }

  return true;
};
