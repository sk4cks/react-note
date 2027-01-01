import i18n from "../i18n";

/** 번역 키가 있으면 그 글, 없으면 빈 값. */
const translateKey = (key, options) => {
  if (!key || !i18n.exists(key)) {
    return "";
  }

  return i18n.t(key, options);
};

/** localeCode로 현재 언어 문구 조회. */
export const translateLocaleCode = (localeCode, localeArgs) => {
  return translateKey(`error.${localeCode}`, localeArgs || undefined);
};

/** 응답의 localeCode를 현재 언어 안내로 바꾸는 조회. 없으면 fallback 키. */
export const apiErrorMessage = (error, fallbackKey) => {
  const data = error?.response?.data;
  const byLocale = translateLocaleCode(data?.localeCode, data?.localeArgs);

  if (byLocale) {
    return byLocale;
  }

  if (!error?.response) {
    return i18n.t("error.NETWORK");
  }

  return fallbackKey ? i18n.t(fallbackKey) : i18n.t("error.REQUEST_FAILED");
};
