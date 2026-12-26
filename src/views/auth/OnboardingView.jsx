/** SNS 첫 로그인 아이디 선택. 로그인 > SNS 로그인 > (아이디가 없을 때). */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "@/api";
import Onboarding from "../../components/auth/Onboarding";
import { validateUserIdFormat } from "../../utils/userIdRule";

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
      const message = error.response?.data?.message;
      if (status === 409) {
        alert("이미 사용 중인 아이디입니다.");
      } else if (message) {
        alert(message);
      } else {
        alert("아이디 등록에 실패했습니다.");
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
