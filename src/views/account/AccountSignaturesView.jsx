/** 계정 서명. 로그인 > 프로필 > 계정정보 > 서명. */
import { useEffect, useState } from "react";
import { API } from "@/api";
import AccountSignatures from "../../components/account/AccountSignatures";
import { normalizeSignature, signatureToEditorHtml } from "../../utils/mailSignature";

/** 서버 서명 목록을 화면 목록으로 변환. */
const toSignatureItems = (items) => (items ?? []).map((item) => ({
  key: String(item.signatureSeq),
  signatureSeq: item.signatureSeq,
  name: item.name ?? "",
  body: normalizeSignature(signatureToEditorHtml(item.body)),
  active: Boolean(item.active),
}));

/** 서명 목록을 저장 비교용 문자열로 변환. */
const signatureSnapshot = (items) => JSON.stringify(items.map((item) => ({
  signatureSeq: item.signatureSeq ?? null,
  name: item.name,
  body: item.body,
  active: item.active,
})));

const AccountSignaturesView = () => {
  const [signatures, setSignatures] = useState([]);
  const [savedSignatures, setSavedSignatures] = useState([]);
  const [editingKey, setEditingKey] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    API.userAPI
      .getSignatures()
      .then((response) => {
        if (!cancelled) {
          const nextSignatures = toSignatureItems(response.data);
          setSignatures(nextSignatures);
          setSavedSignatures(nextSignatures);
          setEditingKey(nextSignatures.find((item) => item.active)?.key ?? nextSignatures[0]?.key ?? null);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error(error);
          alert("서명을 불러오지 못했습니다.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /** 서명 추가. 사용 중인 서명이 없으면 새 서명을 사용으로 지정. */
  const handleAddSignature = () => {
    if (signatures.length >= 10) {
      alert("서명은 10개까지 추가할 수 있습니다.");
      return;
    }

    const key = `new-${Date.now()}`;
    const active = !signatures.some((item) => item.active);
    setSignatures((prev) => [...prev, { key, name: "서명", body: "", active }]);
    setEditingKey(key);
  };

  /** 편집 중인 서명 삭제. */
  const handleRemoveSignature = (key) => {
    if (!window.confirm("이 서명을 삭제할까요?")) {
      return;
    }

    setSignatures((prev) => prev.filter((item) => item.key !== key));
    setEditingKey((current) => {
      if (current !== key) {
        return current;
      }

      const next = signatures.find((item) => item.key !== key);

      return next?.key ?? null;
    });
  };

  /** 편집할 서명 선택. */
  const handleSelectSignature = (key) => {
    setEditingKey(key);
  };

  /** 사용할 서명 지정. key가 없으면 사용 안 함. */
  const handleActiveSignature = (key) => {
    setSignatures((prev) => prev.map((item) => ({ ...item, active: item.key === key })));
  };

  /** 서명 이름 수정. */
  const handleSignatureName = (key, name) => {
    setSignatures((prev) => prev.map((item) => (item.key === key ? { ...item, name } : item)));
  };

  /** 서명 본문 수정. */
  const handleSignatureBody = (key, html) => {
    const body = normalizeSignature(html);
    setSignatures((prev) => prev.map((item) => (item.key === key ? { ...item, body } : item)));
  };

  /** 서명 변경 여부, 이름, 본문, 길이 검사. */
  const validateSignatureForm = () => {
    if (signatureSnapshot(signatures) === signatureSnapshot(savedSignatures)) {
      alert("변경된 내용이 없습니다.");
      return false;
    }

    if (signatures.some((item) => !item.name.trim())) {
      alert("서명 이름을 입력해 주세요.");
      return false;
    }

    if (signatures.some((item) => !item.body)) {
      alert("서명을 입력해 주세요.");
      return false;
    }

    if (signatures.some((item) => item.body.length > 200000)) {
      alert("서명이 너무 깁니다.");
      return false;
    }

    return true;
  };

  /** 서명 목록 저장. */
  const handleSave = async () => {
    if (!validateSignatureForm()) {
      return;
    }

    if (!window.confirm("저장하시겠습니까?")) {
      return;
    }

    setIsSaving(true);

    try {
      await API.userAPI.saveSignatures(signatures.map((item) => ({
        signatureSeq: item.signatureSeq ?? null,
        name: item.name.trim(),
        body: item.body,
        active: item.active,
      })));
      const response = await API.userAPI.getSignatures();
      const nextSignatures = toSignatureItems(response.data);
      setSignatures(nextSignatures);
      setSavedSignatures(nextSignatures);
      setEditingKey(nextSignatures.find((item) => item.active)?.key ?? nextSignatures[0]?.key ?? null);
      alert("저장했습니다.");

    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "저장에 실패했습니다.");

    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AccountSignatures
      signatures = {signatures}
      editingKey = {editingKey}
      isSaving = {isSaving}
      handleAddSignature = {handleAddSignature}
      handleRemoveSignature = {handleRemoveSignature}
      handleSelectSignature = {handleSelectSignature}
      handleActiveSignature = {handleActiveSignature}
      handleSignatureName = {handleSignatureName}
      handleSignatureBody = {handleSignatureBody}
      handleSave = {handleSave}
    />
  );
};

export default AccountSignaturesView;
