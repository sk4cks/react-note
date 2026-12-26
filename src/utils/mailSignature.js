import { escapeHtml } from "./escapeHtml";
import { sanitizeMailHtml } from "./sanitizeMailHtml";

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

/** 작성 본문에 붙일 서명. */
export const signatureMailHtml = (value) => {
  const signature = normalizeSignature(signatureToEditorHtml(value));

  if (!signature) {
    return "";
  }

  return `<p><br></p><p>--</p>${signature}`;
};
