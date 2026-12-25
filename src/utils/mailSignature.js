import { sanitizeMailHtml } from "./sanitizeMailHtml";

/** HTML에 넣을 서명 글자의 특수문자 이스케이프. */
const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

/** 저장된 서명을 편집기 HTML로 변환. 예전 일반 글도 줄마다 문단. */
export const signatureToEditorHtml = (value) => {
  const text = String(value ?? "");

  if (!text.trim()) {
    return "";
  }

  if (/<[a-z][\s\S]*>/i.test(text)) {
    return sanitizeMailHtml(text);
  }

  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => `<p>${escapeHtml(line) || "<br>"}</p>`)
    .join("");
};

/** 빈 편집기 HTML이면 빈 문자열. */
export const normalizeSignature = (html) => {
  const value = sanitizeMailHtml(html ?? "");
  const text = value
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, "")
    .trim();

  if (!text && !/<img\b/i.test(value)) {
    return "";
  }

  return value;
};

/** 새 메일 본문 아래에 붙일 서명. */
export const signatureMailHtml = (value) => {
  const signature = normalizeSignature(signatureToEditorHtml(value));

  if (!signature) {
    return "";
  }

  return `<p><br></p><p>--</p>${signature}`;
};
