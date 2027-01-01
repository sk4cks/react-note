/** 계정 비밀번호. 로그인 > 프로필 > 계정정보 > 비밀번호. */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "@/api";
import AccountPassword from "../../components/account/AccountPassword";
import { isPasswordAllowed, passwordRuleMessage } from "../../utils/userRule";
import i18n from "../../i18n";
import { apiErrorMessage } from "../../utils/apiError";

/** 저장 실패 응답에서 사용자가 볼 문구 조회. */
const accountErrorMessage = (error) => {
  return apiErrorMessage(error, "account.saveFailed");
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
          alert(i18n.t("account.loadFailed"));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  /** 비밀번호 칸, 규칙, 확인 일치 검사. */
  const validatePasswordForm = () => {
    if (!currentPassword && !newPassword && !confirmPassword) {
      alert(i18n.t("account.noChange"));
      return false;
    }

    // 세 칸이 비었는지 먼저 확인.
    if (!currentPassword.trim()) {
      alert(i18n.t("account.needCurrentPassword"));
      return false;
    }

    if (!newPassword.trim()) {
      alert(i18n.t("account.needNewPassword"));
      return false;
    }

    if (!confirmPassword.trim()) {
      alert(i18n.t("account.needNewPasswordConfirm"));
      return false;
    }

    if (!isPasswordAllowed(newPassword)) {
      alert(passwordRuleMessage());
      return false;
    }

    if (newPassword !== confirmPassword) {
      alert(i18n.t("account.newPasswordMismatch"));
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

    if (!window.confirm(i18n.t("account.saveConfirm"))) {
      return;
    }

    setIsSaving(true);

    try {
      await API.userAPI.savePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      alert(i18n.t("account.saved"));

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
