/** 메일 상세. 메일 목록 > 메일 클릭. */
import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { API } from "@/api";
import { startSnsLogin } from "@/oauth/snsLogin";
import { escapeHtml } from "../../utils/escapeHtml";
import { downloadAsAttachments, parseMailAddressList } from "../../utils/mailAttachment";
import { sanitizeMailHtml } from "../../utils/sanitizeMailHtml";
import MailDetail from "../../components/mail/MailDetail";
import NotFoundView from "../errors/NotFoundView";
import i18n, { dateLocale } from "../../i18n";
import { apiErrorMessage } from "../../utils/apiError";

/** 주소 비교용 소문자. */
const mailKey = (value) => (value ?? "").trim().toLowerCase();

/** 같은 주소를 한 번만 남기는 목록. */
const uniqueMails = (values) => {
  const seen = new Set();
  const out = [];

  for (const value of values) {
    const key = mailKey(value);

    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    out.push(value.trim());
  }

  return out;
};

/** 답장 제목. 이미 Re:면 그대로. */
const replySubject = (subject) =>
  (subject ?? "").startsWith("Re:") ? subject : `Re: ${subject ?? ""}`;

/** 전달 제목. 이미 Fwd:면 그대로. */
const forwardSubject = (subject) =>
  (subject ?? "").startsWith("Fwd:") ? subject : `Fwd: ${subject ?? ""}`;

/** 원문 본문. HTML이면 위험한 태그를 걷고, 일반 글이면 문단으로. */
const originalBodyHtml = (message) => {
  if (message.bodyContentType === "text/html") {
    return sanitizeMailHtml(message.body ?? "");
  }

  return `<p>${escapeHtml(message.body ?? "").replaceAll("\n", "<br>")}</p>`;
};

/** 답장·전체 답장 본문 아래에 붙일 원문. */
const replyQuoteHtml = (message) => {
  const when = message.date ? new Date(message.date).toLocaleString(dateLocale()) : "";
  const who = `${message.from ?? ""} <${message.fromEmail ?? ""}>`;

  return `<p><br></p><p>${escapeHtml(i18n.t("detail.replyHeader", { when, who }))}</p><blockquote>${originalBodyHtml(message)}</blockquote>`;
};

/** 전달 본문 위에 붙일 원문. */
const quotedMailHtml = (message) => {
  const lines = [
    i18n.t("detail.forwardBanner"),
    `${i18n.t("detail.from")}: ${message.from} <${message.fromEmail}>`,
    `${i18n.t("detail.date")}: ${message.date ? new Date(message.date).toLocaleString(dateLocale()) : ""}`,
    `${i18n.t("compose.subject")}: ${message.subject ?? ""}`,
    `${i18n.t("detail.to")}: ${message.to ?? ""}`,
  ];

  if (message.cc) {
    lines.push(`${i18n.t("detail.cc")}: ${message.cc}`);
  }

  const header = lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("");

  return `<p><br></p>${header}<p><br></p>${originalBodyHtml(message)}`;
};

/** blob을 파일 이름으로 저장하는 다운로드. */
const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

/** 계정 메일 주소 조회. 전체 답장에서 내 주소를 빼는 값. */
const readMailAddress = async () => {
  const response = await API.userAPI.getAccount();

  return (response.data?.mailAddress ?? "").trim();
};

/** 계정 메일 주소 조회. 비었거나 실패하면 한 번 더 조회. */
const readMailAddressWithRetry = async () => {
  try {
    const mailAddress = await readMailAddress();

    if (mailAddress) {
      return mailAddress;
    }

  } catch {
    // 한 번 더 조회.
  }

  try {
    return await readMailAddress();

  } catch {
    return "";
  }
};

/** 전체 답장 받는 사람·참조. 내 주소를 빼고, 받는 사람이 비면 원래 수신자 복원. */
const replyAllRecipients = (message, myMail) => {
  const from = message.fromEmail ?? "";
  const toList = parseMailAddressList(message.to);
  const ccList = parseMailAddressList(message.cc);
  const mine = mailKey(myMail);
  const withoutMe = (values) => (mine ? values.filter((value) => mailKey(value) !== mine) : values);
  const sentByMe = Boolean(mine) && mailKey(from) === mine;
  let to = sentByMe
    ? uniqueMails(withoutMe(toList))
    : uniqueMails([from, ...withoutMe(toList)]);

  if (to.length === 0) {
    to = uniqueMails(sentByMe ? toList : [from, ...toList]);
  }

  const cc = uniqueMails(withoutMe(ccList)).filter(
    (value) => !to.some((item) => mailKey(item) === mailKey(value))
  );

  return { to, cc };
};

const MailDetailView = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  /** 폴더마다 다른 IMAP UID라, 목록에서 넘어온 폴더로 하는 조회. */
  const activeFolder = location.state?.folder ?? "inbox";
  const [message, setMessage] = useState(null);
  const [myMail, setMyMail] = useState("");
  const [accountReady, setAccountReady] = useState(false); // 전체 답장 전에 내 메일 주소 조회
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // google | generic | delete | null
  const [deleting, setDeleting] = useState(false);
  const [forwarding, setForwarding] = useState(false);
  const forwardGenRef = useRef(0);

  useEffect(() => {
    if (activeFolder === "draft") {
      return;
    }

    let cancelled = false; // 메일을 바꾸면 버리는 이전 응답.
    setLoading(true);
    setError(null);

    API.mailAPI
      .getMessage(id, activeFolder)
      .then((response) => {
        if (!cancelled) {
          setMessage(response.data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err.response?.status === 404) {
            setMessage(null);
            return;
          }

          // Gmail 미연동은 재로그인 안내, 그 외는 일반 오류로 보는 분기.
          const code = err.response?.data?.code;
          setError(code === "MAIL_GOOGLE_NOT_LINKED" ? "google" : "generic");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, activeFolder]);

  /** 전체 답장이 있는 편지함에서 내 메일 주소가 아직 없으면 조회. 실패하면 다음 메일에서 다시 조회. */
  useEffect(() => {
    if (activeFolder === "draft" || activeFolder === "trash" || activeFolder === "scheduled" || myMail) {
      return;
    }

    let cancelled = false;
    setAccountReady(false);

    const loadAccountMail = async () => {
      const mailAddress = await readMailAddressWithRetry();

      if (!cancelled) {
        setMyMail(mailAddress);
        setAccountReady(true);
      }
    };

    void loadAccountMail();

    return () => {
      cancelled = true;
    };
  }, [activeFolder, id, myMail]);

  useEffect(() => {
    setForwarding(false);

    return () => {
      forwardGenRef.current += 1;
    };
  }, [id, activeFolder]);

  /** 첨부 파일 다운로드. */
  const handleDownloadAttachment = async (attachment) => {
    if (deleting || forwarding) {
      return;
    }

    const response = await API.mailAPI.downloadAttachment(
      id,
      attachment.id,
      activeFolder
    );

    saveBlob(response.data, attachment.filename);
  };

  /** 메일 원본을 제목 이름의 .eml 파일로 받는 다운로드. */
  const handleDownloadEml = async () => {
    if (deleting || forwarding) {
      return;
    }

    try {
      const response = await API.mailAPI.downloadRawMessage(id, activeFolder);
      saveBlob(response.data, `${(message.subject ?? "").trim() || i18n.t("detail.untitled")}.eml`);

    } catch (error) {
      console.error(error);
      alert(i18n.t("detail.rawFailed"));
    }
  };

  /** 휴지통이면 완전히, 그 외는 휴지통으로 옮기는 삭제. 예약편지함은 초안으로 만든 뒤 휴지통 이동. */
  const handleDelete = async () => {
    if (deleting || forwarding) {
      return;
    }

    let confirmMessage = i18n.t("inbox.confirmDelete");

    if (activeFolder === "trash") {
      confirmMessage = i18n.t("inbox.confirmTrash");
    } else if (activeFolder === "scheduled") {
      confirmMessage = i18n.t("inbox.confirmScheduleDelete");
    }

    if (!window.confirm(confirmMessage)) {
      return;
    }

    setDeleting(true);

    try {
      await API.mailAPI.deleteMessages(activeFolder, [id]);
      navigate("/mail", {
        state: { folder: activeFolder, refreshFolders: Date.now() },
      });

    } catch (err) {
      if (activeFolder === "scheduled") {
        alert(apiErrorMessage(err, "detail.deleteFailed"));
      }

      setError("delete");
      setDeleting(false);
    }
  };

  /** 예약을 임시보관함 초안으로 옮기고 그 초안을 여는 예약 취소. */
  const handleCancelSchedule = async () => {
    if (deleting) {
      return;
    }

    if (!window.confirm(i18n.t("detail.cancelScheduleConfirm"))) {
      return;
    }

    setDeleting(true);

    try {
      const response = await API.mailAPI.cancelSchedule(id);
      navigate(`/mail/compose?draftId=${encodeURIComponent(response.data.id)}`, {
        state: { fromDraft: true },
      });

    } catch (err) {
      alert(apiErrorMessage(err, "detail.cancelScheduleFailed"));
      setDeleting(false);
    }
  };

  /** 휴지통 메일을 원래 편지함으로 되돌리는 복원. */
  const handleRestore = async () => {
    if (deleting || forwarding) {
      return;
    }

    if (!window.confirm(i18n.t("inbox.confirmRestore"))) {
      return;
    }

    setDeleting(true);

    try {
      await API.mailAPI.restoreMessages([id]);
      navigate("/mail", {
        state: { folder: "trash", refreshFolders: Date.now() },
      });

    } catch {
      setError("restore");
      setDeleting(false);
    }
  };

  if (activeFolder === "draft") {
    return (
      <Navigate
        to = {`/mail/compose?draftId=${encodeURIComponent(id)}`}
        replace
        state = {{ fromDraft: true }}
      />
    );
  }

  if (!loading && !error && !message) {
    return <NotFoundView />;
  }

  return (
    <MailDetail
      loading = {loading} // 본문 조회 중
      error = {error} // google | generic | delete | restore
      onGoogleLogin = {() => startSnsLogin("google")} // Gmail 미연동 때 다시 로그인
      message = {message} // 제목·본문·첨부
      onDownloadAttachment = {handleDownloadAttachment} // 첨부 다운로드
      onBack = {() => {
        if (deleting || forwarding) {
          return;
        }

        navigate("/mail", {
          state: {
            folder: activeFolder,
            // 읽음 처리된 메일의 목록·뱃지 반영.
            ...(message?.unread ? {} : { readMessageId: id, refreshFolders: true }),
          },
        });
      }} // 목록으로
      onReply = {() => {
        if (deleting || forwarding) {
          return;
        }

        navigate("/mail/compose", {
          state: {
            to: message.fromEmail,
            subject: replySubject(message.subject),
            body: replyQuoteHtml(message),
            quoted: true,
            composeKind: "reply",
            returnFolder: activeFolder,
          },
        });
      }} // 답장 작성
      onReplyAll = {() => {
        if (!accountReady || deleting || forwarding) {
          return;
        }

        if (!myMail) {
          alert(i18n.t("detail.accountMailFailed"));
          return;
        }

        const recipients = replyAllRecipients(message, myMail);

        navigate("/mail/compose", {
          state: {
            to: recipients.to.join(", "),
            cc: recipients.cc.join(", "),
            subject: replySubject(message.subject),
            body: replyQuoteHtml(message),
            quoted: true,
            composeKind: "replyAll",
            returnFolder: activeFolder,
          },
        });
      }} // 전체 답장
      onForward = {async () => {
        if (forwarding || deleting) {
          return;
        }

        const forwardGen = forwardGenRef.current;
        setForwarding(true);

        try {
          const files = await downloadAsAttachments(message.attachments, (attachment) =>
            API.mailAPI.downloadAttachment(id, attachment.id, activeFolder)
          );

          if (forwardGen !== forwardGenRef.current) {
            return;
          }

          navigate("/mail/compose", {
            state: {
              subject: forwardSubject(message.subject),
              body: quotedMailHtml(message),
              quoted: true,
              composeKind: "forward",
              returnFolder: activeFolder,
              sourceId: id,
              sourceFolder: activeFolder,
              attachments: files,
            },
          });

        } catch (error) {
          if (forwardGen !== forwardGenRef.current) {
            return;
          }

          console.error(error);
          alert(i18n.t("detail.forwardFailed"));
          setForwarding(false);
        }
      }} // 전달
      forwarding = {forwarding}
      replyAllReady = {accountReady}
      onDownloadEml = {handleDownloadEml} // 더보기 > 메일 다운로드 (.eml)
      onDelete = {handleDelete} // 삭제
      onCancelSchedule = {handleCancelSchedule} // 예약편지함 > 예약 취소
      onRestore = {handleRestore} // 휴지통에서 복원
      deleting = {deleting} // 삭제·복원 요청 중
      folder = {activeFolder} // 이 메일이 있던 편지함
    />
  );
};

export default MailDetailView;
