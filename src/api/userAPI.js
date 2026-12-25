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

  /** 현재 비밀번호가 맞는지 확인. */
  checkPassword: (currentPassword) =>
    httpClient.post("/api/account/password-check", { currentPassword }),

  /** 프로필 사진 저장. image가 있으면 저장, removeImage면 삭제. */
  saveProfileImage: ({ image, originName, removeImage }) =>
    httpClient.post("/api/account/profile-image", { image, originName, removeImage }),

  /** 비밀번호 변경. */
  savePassword: ({ currentPassword, newPassword }) =>
    httpClient.post("/api/account/password", { currentPassword, newPassword }),

  /** 서명 목록 조회. */
  getSignatures: () =>
    httpClient.get("/api/account/signatures"),

  /** 서명 목록 저장. */
  saveSignatures: (signatures) =>
    httpClient.post("/api/account/signatures", signatures),
};

export { userAPI };
