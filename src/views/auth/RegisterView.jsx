/** 로컬 회원가입 (아이디 + 비밀번호). 로그인 > 회원가입. */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "@/api";
import Register from "../../components/auth/Register";
import { isPasswordAllowed, passwordRuleMessage, validateUserIdFormat } from "../../utils/userRule";
import i18n from "../../i18n";
import { apiErrorMessage } from "../../utils/apiError";

/**
 * 아이디 중복확인 결과.
 * - idle: 미확인 (초기 / 아이디 변경 / 확인 요청 실패)
 * - available: 사용 가능
 * - taken: 이미 사용 중
 */
const IDLE_USER_ID_CHECK = { status: "idle", userId: "" };

const RegisterView = () => {
  const navigate = useNavigate();
  const [userInfo, setUserInfo] = useState({
    userId: "",
    password: "",
    passwordConfirm: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChecking, setIsChecking] = useState(false); // 아이디 중복확인 요청 중
  /** 위 status + 확인 당시 userId (폼 아이디와 다를 때는 결과를 무시) */
  const [userIdCheck, setUserIdCheck] = useState(IDLE_USER_ID_CHECK);

  /** 아이디가 바뀌면 버리는 중복확인 결과. */
  const updateUserInfo = (updater) => {
    setUserInfo((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (next.userId !== prev.userId) {
        setUserIdCheck(IDLE_USER_ID_CHECK);
      }

      return next;
    });
  };

  /** Auth에 묻는 아이디 사용 가능 여부. */
  const handleCheckUserId = async () => {
    const { userId } = userInfo;

    if (!validateUserIdFormat(userId)) {
      return;
    }

    setIsChecking(true);

    try {
      const response = await API.authAPI.checkUserId(userId);
      const available = response.data?.available === true;
      setUserIdCheck({
        status: available ? "available" : "taken",
        userId,
      });
      if (available) {
        alert(i18n.t("register.idAvailable"));
      } else {
        alert(i18n.t("register.idTaken"));
      }

    } catch (error) {
      console.error(error);
      setUserIdCheck(IDLE_USER_ID_CHECK);
      alert(apiErrorMessage(error, "register.checkFailed"));

    } finally {
      setIsChecking(false);
    }
  };

  /** 아이디, 중복확인, 비밀번호, 확인 일치 검사. */
  const validateRegisterForm = () => {
    const { userId, password, passwordConfirm } = userInfo;

    // 중복확인을 통과한 그 아이디로만 하는 가입.
    if (!validateUserIdFormat(userId)) {
      return false;
    }

    if (userIdCheck.status !== "available" || userIdCheck.userId !== userId) {
      alert(i18n.t("register.needCheck"));
      return false;
    }

    if (!password) {
      alert(i18n.t("register.needPassword"));
      return false;
    }

    if (!isPasswordAllowed(password)) {
      alert(passwordRuleMessage());
      return false;
    }

    if (password !== passwordConfirm) {
      alert(i18n.t("register.passwordMismatch"));
      return false;
    }

    return true;
  };

  /** 로컬 계정을 만들고 로그인 화면으로 보내는 가입. */
  const handleRegister = async () => {
    const { userId, password } = userInfo;

    if (!validateRegisterForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await API.authAPI.register({ userId, password });
      const mailAddress = response.data?.mailAddress;
      alert(
        mailAddress
          ? i18n.t("register.doneWithMail", { mailAddress })
          : i18n.t("register.done")
      );
      navigate("/login");

    } catch (error) {
      console.error(error);
      const status = error.response?.status;
      if (status === 409) {
        // 가입 사이에 아이디가 선점되면 다시 하게 하는 중복확인.
        setUserIdCheck({ status: "taken", userId });
        alert(i18n.t("register.idTaken"));
      } else {
        alert(apiErrorMessage(error, "register.failed"));
      }

    } finally {
      setIsSubmitting(false);
    }
  };

  const userIdCheckStatus =
    userIdCheck.userId === userInfo.userId ? userIdCheck.status : "idle"; // 아이디를 고치면 미확인

  return (
    <Register
      userInfo = {userInfo} // 아이디·비밀번호·확인
      setUserInfo = {updateUserInfo} // 입력 수정
      handleRegister = {handleRegister} // 가입
      handleCheckUserId = {handleCheckUserId} // 아이디 중복 확인
      isSubmitting = {isSubmitting} // 가입 요청 중
      isChecking = {isChecking} // 중복 확인 중
      userIdCheckStatus = {userIdCheckStatus} // idle | available | taken
    />
  );
};

export default RegisterView;
