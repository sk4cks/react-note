/** 상단 바(Note Mail, Mail, 프로필). 로그인 후 메일 화면에 항상 표시. */
import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { API } from "@/api";
import { clearAuth, getAccessToken, hasSessionHint } from "@/api/httpClient.js";
import NavigationBar from "../../components/nav/NavigationBar"

const NavigationBarView = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!getAccessToken() || hasSessionHint()
  );
  const [userId, setUserId] = useState("");
  const [profileImage, setProfileImage] = useState("");

  useEffect(() => {
    if (!getAccessToken() && !hasSessionHint()) {
      setIsLoggedIn(false);
      setUserId("");
      setProfileImage("");
      return;
    }

    let cancelled = false;

    // access token 또는 refresh cookie가 있을 때 /api/me로 맞추는 로그인 표시.
    API.userAPI.getMe()
      .then((response) => {
        if (cancelled) {
          return;
        }

        setIsLoggedIn(true);
        setUserId(
          response.data.preferredUsername ?? response.data.userId ?? ""
        );
      })
      .catch(async () => {
        if (cancelled) {
          return;
        }

        // 사진 조회가 나중에 끝나도 로그아웃 상태를 덮지 않음.
        cancelled = true;
        await clearAuth();
        setIsLoggedIn(false);
        setUserId("");
        setProfileImage("");
      });

    // 프로필 사진 조회. 실패해도 로그인은 유지.
    API.userAPI.getProfileImage()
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
  }, [location]);

  /** 계정 화면에서 사진을 바꾸면 상단 사진 갱신. */
  useEffect(() => {
    const onChange = (event) => setProfileImage(event.detail || "");
    window.addEventListener("profile-image-changed", onChange);

    return () => window.removeEventListener("profile-image-changed", onChange);
  }, []);

  /** 로그인 화면으로 보내거나 세션을 지우는 로그아웃. */
  const handleAuth = async () => {
    if (isLoggedIn) {
      await clearAuth();
      setIsLoggedIn(false);
      setUserId("");
      setProfileImage("");
      navigate("/", { replace: true });

      return;
    }

    navigate("/login");
  };

  return (
    <NavigationBar
      navigate = {navigate} // 상단 메뉴 이동
      handleAuth = {handleAuth} // 로그인 화면 또는 로그아웃
      isLoggedIn = {isLoggedIn} // 로그인 여부
      userId = {userId} // 사진이 없을 때 보일 첫 글자
      profileImage = {profileImage} // 프로필 사진 data URL
    />
  );
};

export default NavigationBarView;
