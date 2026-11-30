import httpClient from "@/api/httpClient.js";

const userAPI = {
  /** 지금 로그인한 계정 조회. */
  getMe: () =>
    httpClient.get("/api/me"),

  /** 아이디·메일 주소·로그인 방식 조회. */
  getAccount: () =>
    httpClient.get("/api/account"),

  /** 로컬 비밀번호와 메일함 비밀번호 변경. */
  changePassword: ({ currentPassword, newPassword }) =>
    httpClient.post("/api/account/password", { currentPassword, newPassword }),
};

export { userAPI };
