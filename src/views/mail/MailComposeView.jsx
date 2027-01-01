/** 메일 쓰기. 왼쪽 메일 쓰기 / 메일 상세 > 답장·전체 답장·전달 / 임시보관함 > 초안. */
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { API } from "@/api";
import MailCompose from "../../components/mail/MailCompose";
import { escapeHtml } from "../../utils/escapeHtml";
import {
  downloadAsAttachments,
  parseMailAddressList,
  parseMailAddresses,
} from "../../utils/mailAttachment";
import { sanitizeMailHtml } from "../../utils/sanitizeMailHtml";
import { signatureMailHtml } from "../../utils/mailSignature";
import i18n, { dateLocale } from "../../i18n";
import { apiErrorMessage, translateLocaleCode } from "../../utils/apiError";

const AUTOSAVE_MS = 2000;
const SUGGEST_MS = 450;
const DRAFT_ID_SESSION_KEY="mailComposeDraftId";
const DRAFT_SNAPSHOT_KEY="mailComposeSnapshot";
const FROM_DRAFT_SESSION_KEY="mailComposeFromDraft";
const COMPOSE_KIND_SESSION_KEY="mailComposeKind";
const COMPOSE_OPEN_SESSION_KEY="mailComposeOpen";
const COMPOSE_RETURN_SESSION_KEY="mailComposeReturnFolder";
const HIDE_SAVE_MS = 200;

/** 이미지만 있어도 비어 있지 않은 본문인지 확인. */
const isEmptyMailHtml = (html) => {
  if (/<img\b/i.test(html ?? "")) {
    return false;
  }

  const text = (html ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, "")
    .trim();

  return text.length === 0;
};

/** 받는 사람·제목·본문·첨부가 모두 비면 건너뛰는 초안 확인. */
const isEmptyDraft = (form, attachments) => {
  const noRecipients =
    (form.to?.length ?? 0) === 0 &&
    (form.cc?.length ?? 0) === 0 &&
    (form.bcc?.length ?? 0) === 0;

  return (
    noRecipients &&
    !(form.subject ?? "").trim() &&
    isEmptyMailHtml(form.body) &&
    (attachments?.length ?? 0) === 0
  );
};

/** 저장 직후 id가 바뀌면 세션의 새 id로 다시 여는 초안 조회. */
const fetchDraft = async (requestedId) => {
  try {
    const response = await API.mailAPI.getMessage(requestedId, "draft");

    return response.data;

  } catch (err) {
    const fallbackId = sessionStorage.getItem(DRAFT_ID_SESSION_KEY);

    if (err.response?.status === 404 && fallbackId && fallbackId !== requestedId) {
      const response = await API.mailAPI.getMessage(fallbackId, "draft");

      return response.data;
    }

    throw err;
  }
};

/** 새로고침 직후 IMAP id가 바뀌었을 때 되돌리는 마지막 작성 내용. */
const readDraftSnapshot = () => {
  try {
    const raw = sessionStorage.getItem(DRAFT_SNAPSHOT_KEY);

    return raw ? JSON.parse(raw) : null;

  } catch {
    return null;
  }
};

/** 세션 값을 쓰거나, 값이 없으면 지우는 저장. */
const rememberSession = (key, value) => {
  if (!value) {
    sessionStorage.removeItem(key);
    return;
  }

  sessionStorage.setItem(key, String(value));
};

/** 임시보관함에서 연 초안 id를 세션에 남겨 새로고침 뒤에도 삭제 버튼 유지. */
const rememberFromDraft = (id) => {
  rememberSession(FROM_DRAFT_SESSION_KEY, id ? String(id) : null);
};

/** 세션에 남은 임시보관함 초안인지 확인. */
const isFromDraftSession = (id) =>
  Boolean(id) && sessionStorage.getItem(FROM_DRAFT_SESSION_KEY) === String(id);

/** 답장·전달 작성 종류를 세션에 남겨 새로고침 뒤에도 제목 유지. */
const rememberComposeKind = (id, kind) => {
  rememberSession(COMPOSE_KIND_SESSION_KEY, id && kind ? `${id}:${kind}` : null);
};

/** 세션에 남은 답장·전달 작성 종류 조회. */
const composeKindFromSession = (id) => {
  const raw = sessionStorage.getItem(COMPOSE_KIND_SESSION_KEY);

  if (!id || !raw) {
    return "";
  }

  const splitAt = raw.indexOf(":");

  if (splitAt < 0) {
    return "";
  }

  return raw.slice(0, splitAt) === String(id) ? raw.slice(splitAt + 1) : "";
};

/** 자동저장 전 작성 값을 세션에 남겨 새로고침 뒤에도 내용 유지. */
const rememberComposeOpen = (payload) => {
  try {
    sessionStorage.setItem(COMPOSE_OPEN_SESSION_KEY, JSON.stringify(payload));

  } catch {
    try {
      // 용량이 모자라면 첨부를 빼고 남기고, 전달이면 새로고침 뒤 원문에서 다시 받는 저장.
      sessionStorage.setItem(
        COMPOSE_OPEN_SESSION_KEY,
        JSON.stringify({
          ...payload,
          attachments: [],
          attachmentsDropped: payload.attachments.length > 0,
        })
      );

    } catch {
      sessionStorage.removeItem(COMPOSE_OPEN_SESSION_KEY);
    }
  }
};

/** 답장·전달을 연 편지함을 세션에 남겨 새로고침 뒤에도 취소 복귀. */
const rememberReturnFolder = (folder) => {
  rememberSession(COMPOSE_RETURN_SESSION_KEY, folder || null);
};

/** 세션에 남은 답장·전달 복귀 편지함 조회. */
const returnFolderFromSession = () =>
  sessionStorage.getItem(COMPOSE_RETURN_SESSION_KEY) || "";

/** 작성 화면을 끝낼 때 남은 삭제 버튼·작성 종류·복귀 편지함 세션 삭제. */
const clearComposeSession = () => {
  rememberFromDraft(null);
  rememberComposeKind(null);
  rememberReturnFolder(null);
};

/** 답장·전달·새로고침 값을 작성 폼으로 변환. */
const replyForm = (reply) => ({
  to: parseMailAddresses(reply.to ?? ""),
  cc: parseMailAddresses(reply.cc ?? ""),
  bcc: parseMailAddresses(reply.bcc ?? ""),
  subject: reply.subject ?? "",
  body: reply.body ?? "",
});

/** 주소 목록을 세션에 넣을 문자열로 변환. */
const addressText = (value) =>
  Array.isArray(value) ? value.join(", ") : (value ?? "");

/** 새로고침으로 다시 연 작성 값 조회. 읽은 값은 세션에서 삭제. */
const takeReloadedComposeOpen = () => {
  const navigationType = performance.getEntriesByType?.("navigation")?.[0]?.type;
  const raw = sessionStorage.getItem(COMPOSE_OPEN_SESSION_KEY);

  sessionStorage.removeItem(COMPOSE_OPEN_SESSION_KEY);

  if (navigationType !== "reload" || !raw) {
    return null;
  }

  try {
    return JSON.parse(raw);

  } catch {
    return null;
  }
};

/** 초안 첨부를 작성 화면 목록으로 변환. 첨부만 실패해도 여는 본문. */
const loadDraftAttachments = (message, requestedId) =>
  downloadAsAttachments(
    message.attachments,
    (attachment) =>
      API.mailAPI.downloadAttachment(message.id ?? requestedId, attachment.id, "draft"),
    true
  );

/** 원문 메일 첨부를 다시 받아 작성 목록으로 변환. 원문이나 첨부가 실패해도 여는 본문. */
const loadSourceAttachments = async (sourceId, sourceFolder) => {
  try {
    const response = await API.mailAPI.getMessage(sourceId, sourceFolder);

    return await downloadAsAttachments(
      response.data?.attachments,
      (attachment) => API.mailAPI.downloadAttachment(sourceId, attachment.id, sourceFolder),
      true
    );

  } catch {
    return [];
  }
};

const MailComposeView = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const routeState = location.state ?? null;
  const draftIdFromRoute = searchParams.get("draftId") || routeState?.draftId || null;
  const [reloadOpen] = useState(() => {
    const saved = takeReloadedComposeOpen();

    return saved && !draftIdFromRoute ? { ...saved, locationKey: location.key } : null;
  });
  // 새로고침한 그 화면에서만 처음 state보다 앞서는 저장값
  const reply =
    (reloadOpen?.locationKey === location.key ? reloadOpen : null) ?? routeState ?? {};
  const fromDraft =
    Boolean(reply.fromDraft && draftIdFromRoute) || isFromDraftSession(draftIdFromRoute); // 임시보관함에서 연 초안만 삭제 버튼
  const composeKind =
    (reply.composeKind && reply.composeKind !== "new" ? reply.composeKind : "") ||
    composeKindFromSession(draftIdFromRoute);
  const returnFolder =
    reply.returnFolder || (composeKind ? returnFolderFromSession() : "");
  const composeTitle = fromDraft
    ? t("compose.draft")
    : composeKind === "reply"
      ? t("compose.reply")
      : composeKind === "replyAll"
        ? t("compose.replyAll")
        : composeKind === "forward"
          ? t("compose.forward")
          : t("compose.new");
  const [form, setForm] = useState(() => replyForm(reply));
  const [attachments, setAttachments] = useState(reply.attachments ?? []);
  const [sending, setSending] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null); // google | generic | load | delete | 서버 메시지
  const [draftId, setDraftId] = useState(draftIdFromRoute);
  const [loadingDraft, setLoadingDraft] = useState(Boolean(draftIdFromRoute));
  const [loadingSignature, setLoadingSignature] = useState(!draftIdFromRoute);
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | saved | error
  const [suggestion, setSuggestion] = useState(null); // { field, text }
  const [chatMessages, setChatMessages] = useState([]); // 옆 채팅
  const [chatInput, setChatInput] = useState("");
  const [chatSending, setChatSending] = useState(false);

  const formRef = useRef(form);
  const attachmentsRef = useRef(attachments);
  const draftIdRef = useRef(draftId);
  const sendingRef = useRef(sending);
  const loadingDraftRef = useRef(loadingDraft);
  const loadingSignatureRef = useRef(loadingSignature);
  const skipSaveRef = useRef(false);
  const inFlightRef = useRef(false);
  const queuedRef = useRef(false);
  const dirtyRef = useRef(false);
  const editGenRef = useRef(0);
  // 초안 로드와 Quill 첫 onChange는 수정으로 치지 않는 표시.
  const ignoreChangesRef = useRef(Boolean(draftIdFromRoute));
  const loadedIdRef = useRef(null);
  const saveDraftRef = useRef(async () => null);
  const fromDraftRef = useRef(fromDraft);
  const composeKindRef = useRef(composeKind);
  const abortRef = useRef(null);
  const suggestTimerRef = useRef(null);
  const suggestAbortRef = useRef(null);
  const chatGenRef = useRef(0);
  const openGenRef = useRef(0); // 작성 화면을 다시 열 때마다 증가
  const syncingDraftIdRef = useRef(false);
  const openMetaRef = useRef(null); // 새로고침 때 남길 작성 종류·원문 정보

  formRef.current = form;
  attachmentsRef.current = attachments;
  openMetaRef.current = {
    quoted: Boolean(reply.quoted),
    composeKind,
    returnFolder,
    sourceId: reply.sourceId ?? "",
    sourceFolder: reply.sourceFolder ?? "",
  };

  useEffect(() => {
    if (reply.fromDraft && draftIdFromRoute) {
      rememberFromDraft(draftIdFromRoute);
    } else if (!draftIdFromRoute) {
      rememberFromDraft(null);
    }

    if (composeKind && draftIdFromRoute) {
      rememberComposeKind(draftIdFromRoute, composeKind);
    } else if (!draftIdFromRoute && !composeKind) {
      rememberComposeKind(null);
    }

    rememberReturnFolder(composeKind ? returnFolder : null);
  }, [location.key, draftIdFromRoute, reply.fromDraft, composeKind]);

  useEffect(() => {
    if (syncingDraftIdRef.current) {
      syncingDraftIdRef.current = false;
      return;
    }

    // 같은 작성 화면을 다시 열 때 채팅·오류·추천을 비움.
    openGenRef.current += 1;
    chatGenRef.current += 1;
    window.clearTimeout(suggestTimerRef.current);
    suggestAbortRef.current?.abort();
    skipSaveRef.current = false;
    dirtyRef.current = false;
    setError(null);
    setSuggestion(null);
    setChatMessages([]);
    setChatInput("");
    setChatSending(false);
    setSaveStatus("idle");
    setSending(false);
    setDeleting(false);
    setLoadingDraft(Boolean(draftIdFromRoute));
    setLoadingSignature(!draftIdFromRoute);

    if (draftIdFromRoute) {
      return;
    }

    // 같은 작성 화면을 다시 열 때 작성 값 채움.
    setForm(replyForm(reply));
    setAttachments(reply.attachments ?? []);
  }, [location.key]);

  draftIdRef.current = draftId;
  sendingRef.current = sending || scheduling;
  loadingDraftRef.current = loadingDraft;
  loadingSignatureRef.current = loadingSignature;
  fromDraftRef.current = fromDraft;
  composeKindRef.current = composeKind;

  /** 작성 폼 한 칸 수정. prefix는 커서 앞 글. false면 추천 숨김. */
  const handleChange = (field, value, prefix) => {
    setForm((prev) => {
      if (prev[field] === value) {
        return prev;
      }

      if (!ignoreChangesRef.current) {
        dirtyRef.current = true;
        editGenRef.current += 1;
      }

      return { ...prev, [field]: value };
    });

    if (field === "subject" || field === "body") {
      scheduleSuggest(field, value, prefix);
    }
  };

  /** 입력이 잠시 멈추면 커서 뒤 이어쓰기 조회. prefix가 false면 숨김. */
  const scheduleSuggest = (field, value, prefix) => {
    window.clearTimeout(suggestTimerRef.current);

    if (prefix === false) {
      suggestAbortRef.current?.abort();
      setSuggestion(null);

      return;
    }

    if (prefix === null) {
      return;
    }

    const raw = prefix != null ? String(prefix) : (value ?? "");
    const plain = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

    if (plain.length < 2 || ignoreChangesRef.current) {
      setSuggestion(null);

      return;
    }

    suggestTimerRef.current = window.setTimeout(async () => {
      suggestAbortRef.current?.abort();
      const controller = new AbortController();
      suggestAbortRef.current = controller;
      const current = formRef.current;

      try {
        const response = await API.mailAPI.completeMail(
          {
            field,
            text: plain,
            subject: field === "subject" ? value : current.subject,
            body: field === "body" ? value : current.body,
          },
          { signal: controller.signal }
        );
        const text = (response.data?.suggestion ?? "").replace(/\s+$/u, "");

        setSuggestion(text.trim() ? { field, text } : null);

      } catch (err) {
        if (err?.code !== "ERR_CANCELED") {
          setSuggestion(null);
        }
      }
    }, SUGGEST_MS);
  };

  /** Tab·클릭으로 회색 추천을 비우는 닫기. 붙이기는 작성 폼. */
  const acceptSuggestion = () => {
    setSuggestion(null);
  };

  /** 회색 추천 닫기. */
  const dismissSuggestion = () => {
    setSuggestion(null);
  };

  /** 채팅 전송. 실패 메시지도 말풍선으로 표시. */
  const sendChat = async () => {
    const content = chatInput.trim();

    if (!content || chatSending) {
      return;
    }

    const nextMessages = [...chatMessages, { role: "user", content }];
    const chatGen = chatGenRef.current;
    setChatMessages(nextMessages);
    setChatInput("");
    setChatSending(true);

    try {
      const response = await API.mailAPI.chatMail({
        messages: nextMessages,
        subject: formRef.current.subject,
        body: formRef.current.body,
      });

      if (chatGen !== chatGenRef.current) {
        return;
      }

      const rawMessage = (response.data?.message ?? "").trim();
      const localeMessage = translateLocaleCode(response.data?.localeCode);
      const message = localeMessage || rawMessage || i18n.t("compose.aiEmpty");
      const subject = (response.data?.subject ?? "").trim();
      const body = (response.data?.body ?? "").trim();

      setChatMessages((prev) => [...prev, { role: "assistant", content: message, subject, body }]);

    } catch (err) {
      if (chatGen !== chatGenRef.current) {
        return;
      }

      const message = apiErrorMessage(err, "compose.aiFailed");

      setChatMessages((prev) => [...prev, { role: "assistant", content: message }]);

    } finally {
      if (chatGen === chatGenRef.current) {
        setChatSending(false);
      }
    }
  };

  /** 말풍선 제목만 제목 칸에 넣기. 넣는 직후 이어쓰기는 띄우지 않음. */
  const applyChatSubject = (text) => {
    handleChange("subject", String(text ?? "").replace(/\s+/g, " ").trim(), false);
  };

  /** 말풍선 본문을 내용에 넣기. 제목이 있으면 통째로 교체. */
  const applyChatBody = (text, replace) => {
    const current = formRef.current.body ?? "";
    const addition = String(text ?? "")
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `<p>${escapeHtml(line)}</p>`)
      .join("");

    if (!addition) {
      return;
    }

    const empty = !current || current === "<p><br></p>";
    const next = replace || empty ? addition : `${current}${addition}`;

    handleChange("body", next, false);
  };

  /** 첨부 목록 수정. */
  const handleAttachmentsChange = (next) => {
    if (!ignoreChangesRef.current) {
      dirtyRef.current = true;
      editGenRef.current += 1;
    }

    setAttachments(next);
  };

  /** 주소록·그룹·최근 수신자 제안. */
  const suggestRecipients = async (q) => {
    const response = await API.contactAPI.suggestRecipients(q);

    return response.data ?? [];
  };

  const buildDraftPayload = () => {
    const current = formRef.current;
    const payload = {
      to: current.to ?? [],
      cc: current.cc ?? [],
      bcc: current.bcc ?? [],
      subject: current.subject ?? "",
      body: sanitizeMailHtml(current.body),
      attachments: attachmentsRef.current.map(({ filename, contentType, contentBase64 }) => ({
        filename,
        contentType,
        contentBase64,
      })),
    };

    if (draftIdRef.current) {
      payload.id = draftIdRef.current;
    }

    return payload;
  };

  /** 발송·조회 중이거나 수정이 없으면 건너뛰는 초안 저장 확인. */
  const canSaveDraft = () => {
    if (skipSaveRef.current || sendingRef.current || loadingDraftRef.current || loadingSignatureRef.current) {
      return false;
    }

    if (!dirtyRef.current) {
      return false;
    }

    if (isEmptyDraft(formRef.current, attachmentsRef.current)) {
      return false;
    }

    return true;
  };

  /** 저장·조회한 초안 id를 주소와 세션에 맞추는 반영. id가 바뀌어도 삭제 버튼·작성 종류 유지. */
  const applySavedDraftId = (id) => {
    if (!id) {
      return;
    }

    setDraftId(id);
    draftIdRef.current = id;
    loadedIdRef.current = id;
    sessionStorage.setItem(DRAFT_ID_SESSION_KEY, String(id));

    if (fromDraftRef.current) {
      rememberFromDraft(id);
    }

    if (composeKindRef.current) {
      rememberComposeKind(id, composeKindRef.current);
    }

    if (searchParams.get("draftId") !== String(id)) {
      syncingDraftIdRef.current = true;
      setSearchParams({ draftId: String(id) }, { replace: true, state: location.state });
    }
  };

  saveDraftRef.current = async ({ keepalive = false } = {}) => {
    if (!canSaveDraft()) {
      return null;
    }

    if (inFlightRef.current) {
      queuedRef.current = true;

      return null;
    }

    inFlightRef.current = true;
    setSaveStatus("saving");
    const editGen = editGenRef.current;
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const payload = buildDraftPayload();
      const data = keepalive
        ? await API.mailAPI.saveDraftKeepalive(payload)
        : (await API.mailAPI.saveDraft(payload, { signal: abortRef.current.signal })).data;
      const id = data?.id;

      applySavedDraftId(id);

      if (editGenRef.current === editGen) {
        dirtyRef.current = false;
      }

      setSaveStatus("saved");

      return id;

    } catch (err) {
      if (err.code === "ERR_CANCELED" || err.name === "CanceledError") {
        return null;
      }

      setSaveStatus("error");

      return null;

    } finally {
      inFlightRef.current = false;

      if (queuedRef.current && !skipSaveRef.current) {
        queuedRef.current = false;
        void saveDraftRef.current();
      }
    }
  };

  useEffect(() => {
    if (!draftIdFromRoute) {
      sessionStorage.removeItem(DRAFT_ID_SESSION_KEY);
      sessionStorage.removeItem(DRAFT_SNAPSHOT_KEY);
      setLoadingDraft(false);

      return;
    }

    if (loadedIdRef.current === draftIdFromRoute) {
      return;
    }

    let cancelled = false;
    setLoadingDraft(true);
    setError(null);

    const loadDraft = async () => {
      try {
        const message = await fetchDraft(draftIdFromRoute);

        if (cancelled) {
          return;
        }

        const files = await loadDraftAttachments(message, draftIdFromRoute);

        if (cancelled) {
          return;
        }

        setForm({
          to: parseMailAddressList(message.to),
          cc: parseMailAddressList(message.cc),
          bcc: parseMailAddressList(message.bcc),
          subject:
            message.subject === "(no subject)" ? "" : (message.subject ?? ""),
          body: message.body ?? "",
        });
        setAttachments(files);
        applySavedDraftId(message.id ?? draftIdFromRoute);

      } catch {
        const snapshot = readDraftSnapshot();
        const latestId = sessionStorage.getItem(DRAFT_ID_SESSION_KEY);
        const canRestore =
          snapshot?.form &&
          (String(snapshot.id ?? "") === String(draftIdFromRoute) ||
            (latestId && String(snapshot.id ?? "") === String(latestId)));

        if (cancelled) {
          return;
        }

        if (canRestore) {
          setForm(snapshot.form);
          applySavedDraftId(snapshot.id ?? draftIdFromRoute);

          return;
        }

        setError("load");

      } finally {
        if (!cancelled) {
          setLoadingDraft(false);
        }
      }
    };

    void loadDraft();

    return () => {
      cancelled = true;
    };
  }, [draftIdFromRoute]);

  useEffect(() => {
    if (draftIdFromRoute) {
      setLoadingSignature(false);
      return;
    }

    if (reply.signatureApplied) {
      setLoadingSignature(false);
      return;
    }

    let cancelled = false;
    setLoadingSignature(true);

    // 새 메일·답장·전달에만 사용 중인 서명 삽입. 초안이면 서명 삽입 생략.
    API.userAPI
      .getSignatures()
      .then((response) => {
        if (cancelled) {
          return;
        }

        const activeSignature = (response.data ?? []).find((item) => item.active);
        const html = signatureMailHtml(activeSignature?.body);

        if (!html) {
          return;
        }

        setForm((prev) => {
          // 답장·전달 원문 위에는 서명을 붙이고, 이미 쓴 본문은 그대로.
          if (reply.quoted) {
            return { ...prev, body: `${html}${prev.body}` };
          }

          if (prev.body) {
            return prev;
          }

          return { ...prev, body: html };
        });
      })
      .catch(() => {
        // 서명 조회 실패 시 서명 없이 작성.
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingSignature(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [draftIdFromRoute, reply.quoted, reply.signatureApplied, location.key]);

  useEffect(() => {
    if (loadingDraft || loadingSignature) {
      ignoreChangesRef.current = true;

      return;
    }

    const ready = window.setTimeout(() => {
      ignoreChangesRef.current = false;
    }, 100);

    return () => window.clearTimeout(ready);
  }, [loadingDraft, loadingSignature]);

  useEffect(() => {
    if (loadingDraft || loadingSignature || sending || scheduling || !dirtyRef.current) {
      return;
    }

    const timer = setTimeout(() => {
      void saveDraftRef.current();
    }, AUTOSAVE_MS);

    return () => clearTimeout(timer);
  }, [form, attachments, loadingDraft, loadingSignature, sending, scheduling]);

  useEffect(() => {
    if (loadingDraft || loadingSignature || error === "load") {
      return;
    }

    try {
      sessionStorage.setItem(
        DRAFT_SNAPSHOT_KEY,
        JSON.stringify({ id: draftId, form })
      );

    } catch {
      // 용량이 모자라면 서버 id만으로 여는 초안.
    }
  }, [form, draftId, loadingDraft, loadingSignature, error]);

  /** 새로고침 전 세션에 못 남긴 전달 첨부를 원문에서 다시 받는 복원. 다른 작성 화면을 열면 버림. */
  useEffect(() => {
    if (!reloadOpen?.attachmentsDropped || !reloadOpen.sourceId || !reloadOpen.sourceFolder) {
      return;
    }

    let cancelled = false;
    const openGen = openGenRef.current;

    const restoreAttachments = async () => {
      const files = await loadSourceAttachments(reloadOpen.sourceId, reloadOpen.sourceFolder);

      if (cancelled || openGen !== openGenRef.current || files.length === 0) {
        return;
      }

      // 다시 받은 첨부도 초안에 남도록 수정 표시.
      dirtyRef.current = true;
      editGenRef.current += 1;
      setAttachments(files);
    };

    void restoreAttachments();

    return () => {
      cancelled = true;
    };
  }, [reloadOpen]);

  /** 탭만 가리면 저장하고, 새로고침이면 취소하는 임시저장. 자동저장 전 작성 내용은 세션에 남김. */
  useEffect(() => {
    let hideTimer = 0;

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hideTimer = window.setTimeout(() => {
          void saveDraftRef.current();
        }, HIDE_SAVE_MS);

        return;
      }

      window.clearTimeout(hideTimer);
    };

    const onPageHide = () => {
      window.clearTimeout(hideTimer);
      queuedRef.current = false;
      abortRef.current?.abort();

      if (
        draftIdRef.current ||
        skipSaveRef.current ||
        isEmptyDraft(formRef.current, attachmentsRef.current)
      ) {
        return;
      }

      // 새로고침 직후에만 읽는 작성 값 저장.
      rememberComposeOpen({
        ...openMetaRef.current,
        to: addressText(formRef.current.to),
        cc: addressText(formRef.current.cc),
        bcc: addressText(formRef.current.bcc),
        subject: formRef.current.subject ?? "",
        body: formRef.current.body ?? "",
        attachments: attachmentsRef.current,
        signatureApplied: !loadingSignatureRef.current,
      });
    };

    const onPageShow = (event) => {
      // 뒤로가기 캐시로 되살아나면 남긴 작성 값 삭제.
      if (event.persisted) {
        sessionStorage.removeItem(COMPOSE_OPEN_SESSION_KEY);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      window.clearTimeout(hideTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  /** 임시보관함에서 연 초안을 휴지통으로 옮기는 삭제. */
  const handleDelete = async () => {
    const id = draftIdRef.current || draftIdFromRoute;

    if (!id || sending || scheduling || deleting) {
      return;
    }

    if (!window.confirm(i18n.t("compose.deleteConfirm"))) {
      return;
    }

    while (inFlightRef.current) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    skipSaveRef.current = true;
    setDeleting(true);
    setError(null);

    try {
      await API.mailAPI.deleteMessages("draft", [id]);
      sessionStorage.removeItem(DRAFT_ID_SESSION_KEY);
      sessionStorage.removeItem(DRAFT_SNAPSHOT_KEY);
      clearComposeSession();
      navigate("/mail", { state: { folder: "draft", refreshFolders: Date.now() } });

    } catch (err) {
      skipSaveRef.current = false;
      console.error(err);
      setError("delete");
      setDeleting(false);
    }
  };

  /** 수정분이 있으면 저장이 끝난 뒤 이동하는 목록 복귀. */
  const handleCancel = async () => {
    if (scheduling) {
      return;
    }

    while (inFlightRef.current) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    if (dirtyRef.current) {
      await saveDraftRef.current();
    }

    skipSaveRef.current = true;
    clearComposeSession();
    navigate("/mail", {
      state: {
        folder: fromDraft
          ? "draft"
          : returnFolder || (draftIdFromRoute ? "draft" : "inbox"),
      },
    });
  };

  /** 받는 사람, 제목, 본문·첨부 검사. */
  const validateSendForm = () => {
    if ((form.to ?? []).length === 0) {
      alert(i18n.t("compose.needTo"));
      return false;
    }

    if (!(form.subject ?? "").trim()) {
      alert(i18n.t("compose.needSubject"));
      return false;
    }

    if (isEmptyMailHtml(form.body) && attachments.length === 0) {
      alert(i18n.t("compose.needBody"));
      return false;
    }

    return true;
  };

  /** 발송 실패 응답에서 화면에 보일 오류 조회. */
  const sendErrorFrom = (err) => {
    const data = err.response?.data;
    const code = data?.code;
    const fieldErrors = data?.errors;
    const fieldMessage =
      fieldErrors && typeof fieldErrors === "object"
        ? Object.values(fieldErrors).filter(Boolean).join(" ")
        : "";
    const message = fieldMessage || data?.message;

    if (code === "MAIL_GOOGLE_NOT_LINKED") {
      return "google";
    }

    if (message) {
      return apiErrorMessage(err, "compose.sendFailed");
    }

    return "generic";
  };

  /** 메일을 보내고 보낸편지함으로 가는 발송. */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateSendForm()) {
      return;
    }

    if (!window.confirm(i18n.t("compose.sendConfirm"))) {
      return;
    }

    const to = form.to ?? [];
    const cc = form.cc ?? [];
    const bcc = form.bcc ?? [];

    skipSaveRef.current = true;
    setSending(true);
    setError(null);

    try {
      while (inFlightRef.current) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      const body = isEmptyMailHtml(form.body)
        ? "<p></p>"
        : sanitizeMailHtml(form.body);

      await API.mailAPI.sendMail({
        to,
        cc,
        bcc,
        subject: form.subject,
        body,
        attachments: attachments.map(({ filename, contentType, contentBase64 }) => ({
          filename,
          contentType,
          contentBase64,
        })),
        draftId: draftIdRef.current || undefined,
      });
      clearComposeSession();
      navigate("/mail", { state: { folder: "sent" } });

    } catch (err) {
      skipSaveRef.current = false;
      setError(sendErrorFrom(err));

    } finally {
      setSending(false);
    }
  };

  /** 고른 시각으로 예약을 걸고 예약편지함으로 가는 보내기 예약. */
  const handleSchedule = async (value) => {
    if (sending || scheduling || deleting) {
      return;
    }

    if (!validateSendForm()) {
      return;
    }

    const sendAt = new Date(value);
    const yearAhead = new Date();

    yearAhead.setFullYear(yearAhead.getFullYear() + 1);

    if (Number.isNaN(sendAt.getTime()) || sendAt.getTime() <= Date.now()) {
      alert(i18n.t("compose.schedulePast"));
      return;
    }

    if (sendAt.getTime() > yearAhead.getTime()) {
      alert(i18n.t("compose.scheduleYear"));
      return;
    }

    if (!window.confirm(i18n.t("compose.scheduleConfirm", { when: sendAt.toLocaleString(dateLocale()) }))) {
      return;
    }

    skipSaveRef.current = true;
    setScheduling(true);
    setError(null);

    try {
      while (inFlightRef.current) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      const body = isEmptyMailHtml(form.body)
        ? "<p></p>"
        : sanitizeMailHtml(form.body);

      await API.mailAPI.scheduleMail(
        {
          to: form.to ?? [],
          cc: form.cc ?? [],
          bcc: form.bcc ?? [],
          subject: form.subject,
          body,
          attachments: attachments.map(({ filename, contentType, contentBase64 }) => ({
            filename,
            contentType,
            contentBase64,
          })),
          draftId: draftIdRef.current || undefined,
        },
        sendAt.toISOString()
      );
      clearComposeSession();
      navigate("/mail", { state: { folder: "scheduled", refreshFolders: Date.now() } });

    } catch (err) {
      skipSaveRef.current = false;
      setError(sendErrorFrom(err));

    } finally {
      setScheduling(false);
    }
  };

  return (
    <MailCompose
      form = {form} // 받는 사람·제목·본문
      attachments = {attachments} // 첨부 목록
      onChange = {handleChange} // 폼 한 칸 수정
      onAttachmentsChange = {handleAttachmentsChange} // 첨부 목록 수정
      onSubmit = {handleSubmit} // 발송
      onSchedule = {handleSchedule} // 고른 시각으로 보내기 예약
      onCancel = {handleCancel} // 목록으로
      onDelete = {fromDraft ? handleDelete : null} // 임시보관함에서 연 초안만 삭제
      title = {composeTitle} // 새 메일·답장·전체 답장·전달·초안
      sending = {sending} // 발송 요청 중
      scheduling = {scheduling} // 예약 요청 중
      deleting = {deleting} // 초안 삭제 요청 중
      onSuggest = {suggestRecipients} // 수신자 자동완성 조회
      error = {error} // google | generic | load | delete | 서버 메시지
      saveStatus = {saveStatus} // idle | saving | saved | error
      loading = {loadingDraft || loadingSignature} // 초안·서명 조회 중
      suggestion = {suggestion} // 커서 뒤 회색 이어쓰기
      onAcceptSuggestion = {acceptSuggestion} // Tab·클릭으로 추천 반영
      onDismissSuggestion = {dismissSuggestion} // Esc로 추천 닫기
      chatMessages = {chatMessages} // 옆 채팅
      chatInput = {chatInput} // 채팅 입력
      onChatInput = {setChatInput} // 채팅 입력 수정
      onChatSend = {sendChat} // 채팅 전송
      chatSending = {chatSending} // 채팅 답변 대기
      onApplySubject = {applyChatSubject} // 말풍선을 제목으로
      onApplyBody = {applyChatBody} // 말풍선을 본문 뒤에
    />
  );
};

export default MailComposeView;
