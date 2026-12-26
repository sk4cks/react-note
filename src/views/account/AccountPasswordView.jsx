/** 계정 비밀번호. 로그인 > 프로필 > 계정정보 > 비밀번호. */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "@/api";
import AccountPassword from "../../components/account/AccountPassword";
import { isPasswordAllowed, passwordRuleMessage } from "../../utils/passwordRule";

/** 저장 실패 응답에서 사용자가 볼 문구 조회. */
const accountErrorMessage = (error) => {
  const data = error.response?.data;

  if (data?.message) {
    return data.message;
  }

  const fieldMessage = data?.errors && Object.values(data.errors).find((value) => value);

  if (fieldMessage) {
    return fieldMessage;
  }

  if (data?.code === "INVALID_CREDENTIALS") {
    return "현재 비밀번호가 올바르지 않습니다.";
  }

  if (data?.code === "MAILCOW_ERROR") {
    return "메일함 비밀번호를 바꾸지 못했습니다.";
  }

  if (!error.response) {
    return "서버에 연결하지 못했습니다.";
  }

  return "저장에 실패했습니다.";
};

const AccountPasswordView = () => {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLocal, setIsLocal] = useState(false);

  useEffect(() => {
    let cancelled = false;

    API.userAPI
      .getAccount()
      .then((response) => {
        if (cancelled) {
          return;
        }

        // SNS 계정이면 프로필로 이동.
        if (response.data?.authProvider !== "LOCAL") {
          navigate("/account", { replace: true });
          return;
        }

        setIsLocal(true);
      })
      .catch((error) => {
        if (!cancelled) {
          console.error(error);
          alert("계정 정보를 불러오지 못했습니다.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  /** 비밀번호 칸, 규칙, 확인 일치 검사. */
  const validatePasswordForm = () => {
    if (!currentPassword && !newPassword && !confirmPassword) {
      alert("변경된 내용이 없습니다.");
      return false;
    }

    // 세 칸이 비었는지 먼저 확인.
    if (!currentPassword.trim()) {
      alert("현재 비밀번호를 입력해 주세요.");
      return false;
    }

    if (!newPassword.trim()) {
      alert("새 비밀번호를 입력해 주세요.");
      return false;
    }

    if (!confirmPassword.trim()) {
      alert("새 비밀번호 확인을 입력해 주세요.");
      return false;
    }

    if (!isPasswordAllowed(newPassword)) {
      alert(passwordRuleMessage);
      return false;
    }

    if (newPassword !== confirmPassword) {
      alert("새 비밀번호가 일치하지 않습니다.");
      return false;
    }

    return true;
  };

  /** 입력된 비밀번호 저장. */
  const handleSave = async () => {
    if (!validatePasswordForm()) {
      return;
    }

    // 현재 비밀번호가 틀리면 저장 확인 전에 안내.
    setIsSaving(true);

    try {
      await API.userAPI.checkPassword(currentPassword);

    } catch (error) {
      console.error(error);
      alert(accountErrorMessage(error));
      return;

    } finally {
      setIsSaving(false);
    }

    if (!window.confirm("저장하시겠습니까?")) {
      return;
    }

    setIsSaving(true);

    try {
      await API.userAPI.savePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      alert("저장했습니다.");

    } catch (error) {
      console.error(error);
      alert(accountErrorMessage(error));

    } finally {
      setIsSaving(false);
    }
  };

  if (!isLocal) {
    return null;
  }

  return (
    <AccountPassword
      currentPassword = {currentPassword}
      setCurrentPassword = {setCurrentPassword}
      newPassword = {newPassword}
      setNewPassword = {setNewPassword}
      confirmPassword = {confirmPassword}
      setConfirmPassword = {setConfirmPassword}
      isSaving = {isSaving}
      handleSave = {handleSave}
    />
  );
};

export default AccountPasswordView;
