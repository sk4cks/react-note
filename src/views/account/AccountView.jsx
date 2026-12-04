/** 내 계정. 로그인 > 프로필 > 계정정보. */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "@/api";
import { clearAuth } from "@/api/httpClient.js";
import Account from "../../components/account/Account";

const AccountView = () => {
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [profileImage, setProfileImage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    API.userAPI
      .getAccount()
      .then((response) => {
        if (!cancelled) {
          setAccount(response.data);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error(error);
          alert("계정 정보를 불러오지 못했습니다.");
        }
      });

    API.userAPI
      .getProfileImage()
      .then((response) => {
        if (!cancelled) {
          setProfileImage(response.data.image || "");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProfileImage("");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /** 고른 사진을 줄여 프로필로 저장. */
  const handlePhotoChange = (file) => {
    if (!file.type.startsWith("image/")) {
      alert("사진 파일만 등록할 수 있습니다.");
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      alert("사진을 읽지 못했습니다.");
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        alert("사진을 읽지 못했습니다.");
      };
      img.onload = async () => {
        const maxEdge = 160;
        const scale = Math.min(maxEdge / img.width, maxEdge / img.height, 1);
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");

        if (!context) {
          alert("사진을 읽지 못했습니다.");
          return;
        }

        context.drawImage(img, 0, 0, width, height);
        const image = canvas.toDataURL("image/jpeg", 0.85);

        setIsUploading(true);

        try {
          await API.userAPI.saveProfileImage(image);
          setProfileImage(image);
          window.dispatchEvent(new CustomEvent("profile-image-changed", { detail: image }));

        } catch (error) {
          console.error(error);
          alert(error.response?.data?.message || "프로필 사진 등록에 실패했습니다.");

        } finally {
          setIsUploading(false);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  /** 로컬 비밀번호와 메일함 비밀번호를 함께 변경. */
  const handlePasswordSubmit = async () => {
    if (!currentPassword || !newPassword) {
      alert("비밀번호를 입력해 주세요.");
      return;
    }

    if (newPassword.length < 4) {
      alert("비밀번호는 4자 이상이어야 합니다.");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("새 비밀번호가 일치하지 않습니다.");
      return;
    }

    setIsSaving(true);

    try {
      await API.userAPI.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      alert("비밀번호를 변경했습니다.");

    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "비밀번호 변경에 실패했습니다.");

    } finally {
      setIsSaving(false);
    }
  };

  /** 계정과 메일함을 지우고 로그아웃하는 탈퇴. */
  const handleWithdraw = async () => {
    if (!window.confirm("탈퇴하면 계정과 메일함이 삭제됩니다. 계속할까요?")) {
      return;
    }

    setIsWithdrawing(true);

    try {
      await API.authAPI.withdraw();
      await clearAuth();
      navigate("/", { replace: true });

    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "탈퇴에 실패했습니다.");
      setIsWithdrawing(false);
    }
  };

  return (
    <Account
      account = {account}
      profileImage = {profileImage}
      isUploading = {isUploading}
      handlePhotoChange = {handlePhotoChange}
      currentPassword = {currentPassword}
      setCurrentPassword = {setCurrentPassword}
      newPassword = {newPassword}
      setNewPassword = {setNewPassword}
      confirmPassword = {confirmPassword}
      setConfirmPassword = {setConfirmPassword}
      isSaving = {isSaving}
      handlePasswordSubmit = {handlePasswordSubmit}
      isWithdrawing = {isWithdrawing}
      handleWithdraw = {handleWithdraw}
    />
  );
};

export default AccountView;
