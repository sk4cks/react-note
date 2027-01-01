/** 로컬·SNS 로그인. 홈(비로그인) / 회원가입 > 로그인 / 상단 Login. */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "@/api";
import { startSnsLogin } from "@/oauth/snsLogin.js";
import i18n from "../../i18n";
import Login from "../../components/auth/Login";
import { apiErrorMessage } from "../../utils/apiError";

const LoginView = () => {
  const navigate = useNavigate();
  const [userInfo, setUserInfo] = useState({ userId: "", password: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** 아이디·비밀번호 로그인. */
  const handleLogin = async () => {
    if (!userInfo.userId || !userInfo.password) {
      alert(i18n.t("login.needCredentials"));
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await API.authAPI.login({ ...userInfo });

      if (!response.data?.access_token) {
        throw new Error("access_token missing");
      }

      navigate("/");

    } catch (error) {
      console.error(error);
      alert(apiErrorMessage(error, "login.failed"));

    } finally {
      setIsSubmitting(false);
    }
  };

  /** Google, Kakao, Naver OAuth 시작. */
  const handleSnsLogin = async (provider) => {
    try {
      await startSnsLogin(provider);

    } catch (error) {
      console.error(error);
      alert(i18n.t("login.snsUnavailable"));
    }
  };

  return (
    <Login
      userInfo = {userInfo} // 아이디·비밀번호
      setUserInfo = {setUserInfo} // 입력 수정
      handleLogin = {handleLogin} // 로컬 로그인
      onSnsLogin = {handleSnsLogin} // SNS 로그인 시작
      isSubmitting = {isSubmitting} // 로그인 요청 중
    />
  );
};

export default LoginView;
