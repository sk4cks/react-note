import httpClient from "@/api/httpClient.js";

const userAPI = {
  /** 지금 로그인한 계정 조회. */
  getMe: () =>
    httpClient.get("/api/me"),

  /** 아이디·메일 주소·로그인 방식 조회. */
  getAccount: () =>
    httpClient.get("/api/account"),

  /** 프로필 사진 data URL 조회. */
  getProfileImage: () =>
    httpClient.get("/api/account/profile-image"),

  /** 입력된 사진과 비밀번호 저장. 빈 값은 유지. removeImage면 사진 삭제. */
  saveAccount: ({ image, originName, currentPassword, newPassword, removeImage }) =>
    httpClient.post("/api/account", { image, originName, currentPassword, newPassword, removeImage }),
};

export { userAPI };
