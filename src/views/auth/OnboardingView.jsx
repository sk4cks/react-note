/** SNS 첫 로그인 아이디 선택. 로그인 > SNS 로그인 > (아이디가 없을 때). */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "@/api";
import Onboarding from "../../components/auth/Onboarding";
import { validateUserIdFormat } from "../../utils/userRule";
import i18n from "../../i18n";
import { apiErrorMessage } from "../../utils/apiError";

const OnboardingView = () => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** SNS 계정 아이디를 등록하고 홈으로 가는 완료. */
  const handleSubmit = async () => {
    if (!validateUserIdFormat(userId)) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await API.authAPI.completeSocialOnboarding({ userId });
      if (!response.data?.access_token) {
        throw new Error("access_token missing");
      }

      navigate("/");

    } catch (error) {
      console.error(error);
      const status = error.response?.status;
      if (status === 409) {
        alert(i18n.t("register.idTaken"));
      } else {
        alert(apiErrorMessage(error, "onboarding.failed"));
      }

    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Onboarding
      userId = {userId} // 고른 아이디
      setUserId = {setUserId} // 아이디 수정
      handleSubmit = {handleSubmit} // 아이디 등록
      isSubmitting = {isSubmitting} // 등록 요청 중
    />
  );
};

export default OnboardingView;
