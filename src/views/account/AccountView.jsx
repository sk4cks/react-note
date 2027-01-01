/** 계정 프로필. 로그인 > 프로필 > 계정정보 > 프로필. */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "@/api";
import { clearAuth } from "@/api/httpClient.js";
import Account from "../../components/account/Account";
import i18n from "../../i18n";
import { apiErrorMessage } from "../../utils/apiError";

const PROFILE_IMAGE_MAX_EDGE = 160; // 프로필 사진 긴 변

/** 고른 사진을 최대 160px jpeg로 줄이는 변환. */
const resizeProfileImage = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error("read"));
  reader.onload = () => {
    const img = new Image();
    img.onerror = () => reject(new Error("read"));
    img.onload = () => {
      const scale = Math.min(PROFILE_IMAGE_MAX_EDGE / img.width, PROFILE_IMAGE_MAX_EDGE / img.height, 1);
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");

      if (!context) {
        reject(new Error("read"));
        return;
      }

      context.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

/** 저장 실패 응답에서 사용자가 볼 문구 조회. */
const accountErrorMessage = (error) => {
  return apiErrorMessage(error, "account.saveFailed");
};

const AccountView = () => {
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [profileImage, setProfileImage] = useState("");
  const [savedProfileImage, setSavedProfileImage] = useState("");
  const [originName, setOriginName] = useState("");
  const [photoDirty, setPhotoDirty] = useState(false);
  const [photoRemoved, setPhotoRemoved] = useState(false);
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
          alert(i18n.t("account.loadFailed"));
        }
      });

    // 프로필 사진 조회. 실패하면 빈 사진.
    API.userAPI
      .getProfileImage()
      .then((response) => {
        if (!cancelled) {
          const image = response.data.image || "";
          setProfileImage(image);
          setSavedProfileImage(image);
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

  /** 고른 사진을 줄여 화면에 표시. */
  const handlePhotoChange = async (file) => {
    if (!file.type.startsWith("image/")) {
      alert(i18n.t("account.photoOnly"));
      return;
    }

    try {
      setProfileImage(await resizeProfileImage(file));
      setOriginName(file.name);
      setPhotoDirty(true);
      setPhotoRemoved(false);

    } catch (error) {
      console.error(error);
      alert(i18n.t("account.photoReadFailed"));
    }
  };

  /** 고른 사진을 지우고 저장 시 서버 사진도 삭제. */
  const handleRemovePhoto = () => {
    setProfileImage("");
    setOriginName("");
    setPhotoDirty(false);
    setPhotoRemoved(savedProfileImage !== "");
  };

  /** 바뀐 사진 저장. */
  const handleSave = async () => {
    if (!photoDirty && !photoRemoved) {
      alert(i18n.t("account.noChange"));
      return;
    }

    if (!window.confirm(i18n.t("account.saveConfirm"))) {
      return;
    }

    setIsSaving(true);

    try {
      await API.userAPI.saveProfileImage({
        image: photoDirty ? profileImage : null,
        originName: photoDirty ? originName : null,
        removeImage: photoRemoved && !photoDirty,
      });

      const nextImage = photoDirty ? profileImage : "";
      window.dispatchEvent(new CustomEvent("profile-image-changed", { detail: nextImage }));
      setSavedProfileImage(nextImage);
      setPhotoDirty(false);
      setPhotoRemoved(false);
      alert(i18n.t("account.saved"));

    } catch (error) {
      console.error(error);

      if (photoRemoved) {
        setProfileImage(savedProfileImage);
        setPhotoRemoved(false);
      }

      alert(accountErrorMessage(error));

    } finally {
      setIsSaving(false);
    }
  };

  /** 계정과 메일함을 지우고 로그아웃하는 탈퇴. */
  const handleWithdraw = async () => {
    if (!window.confirm(i18n.t("account.withdrawConfirm"))) {
      return;
    }

    setIsWithdrawing(true);

    try {
      await API.authAPI.withdraw();
      await clearAuth();
      navigate("/", { replace: true });

    } catch (error) {
      console.error(error);
      alert(apiErrorMessage(error, "account.withdrawFailed"));
      setIsWithdrawing(false);
    }
  };

  return (
    <Account
      account = {account}
      profileImage = {profileImage}
      handlePhotoChange = {handlePhotoChange}
      handleRemovePhoto = {handleRemovePhoto}
      isSaving = {isSaving}
      handleSave = {handleSave}
      isWithdrawing = {isWithdrawing}
      handleWithdraw = {handleWithdraw}
    />
  );
};

export default AccountView;
