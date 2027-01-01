import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, ButtonGroup, Card, Form, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import i18n from "../../i18n";
import {
  MAIL_MAX_ATTACHMENTS,
  MAIL_MAX_BYTES,
  dataUrlToBase64,
  estimateBase64Bytes,
  formatBytes,
  mailPayloadBytes,
  readFileAsDataUrl,
} from "../../utils/mailAttachment";
import MailComposeChat from "./MailComposeChat";
import MailRecipientField from "./MailRecipientField";

const TOOLBAR_CONTAINER = [
  [{ header: [1, 2, false] }],
  ["bold", "italic", "underline", "strike"],
  [{ color: [] }, { background: [] }],
  [{ list: "ordered" }, { list: "bullet" }],
  [{ indent: "-1" }, { indent: "+1" }],
  ["link", "image"],
  ["clean"],
];

const iconProps = {
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
};

/** 본문 편집 모드 아이콘. */
const RichTextIcon = () => {
  return (
    <svg {...iconProps}>
      <path d="M2.5 4h11M2.5 8h11M2.5 12h6" />
    </svg>
  );
};

/** HTML 소스 편집 모드 아이콘. */
const SourceIcon = () => {
  return (
    <svg {...iconProps}>
      <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9.5 3l-3 10" />
    </svg>
  );
};

const DATA_URL = /data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/g; // 본문 인라인 이미지

/** OS에서 파일을 끌고 왔는지. */
const hasDraggedFiles = (event) =>
  [...(event.dataTransfer?.types ?? [])].includes("Files");

/**
 * 긴 data URL을 짧은 자리표시자로 접고, 원본은 따로 두는 본문 축약.
 */
const collapseDataUrls = (html) => {
  const images = [];
  const collapsed = html.replace(DATA_URL, (dataUrl, mimeType, base64) => {
    const size = formatBytes(estimateBase64Bytes(base64));
    const placeholder = `data:${mimeType};base64,#img${images.length + 1}#(${size})`;
    images.push({ placeholder, dataUrl });
    return placeholder;
  });

  return { collapsed, images };
};

/** 사용자가 고치지 않은 자리표시자만 원본 data URL로 되돌리는 복원. */
const expandDataUrls = (html, images) => {
  return images.reduce(
    (acc, { placeholder, dataUrl }) => acc.split(placeholder).join(dataUrl),
    html
  );
};

/** 메일 쓰기 폼(수신자·본문·첨부). */
const MailCompose = ({
  form, // 받는 사람·제목·본문
  attachments = [], // 첨부 목록
  onChange, // 폼 한 칸 수정
  onAttachmentsChange, // 첨부 목록 수정
  onSubmit, // 발송
  onSchedule, // 고른 시각으로 보내기 예약
  onCancel, // 목록으로
  onDelete = null, // 임시보관함 초안 삭제. 새 메일에는 없음
  title, // 새 메일·답장·전체 답장·전달·초안
  sending = false, // 발송 요청 중
  scheduling = false, // 예약 요청 중
  deleting = false, // 초안 삭제 요청 중
  onSuggest, // 수신자 자동완성 조회
  error = null, // google | generic | load | delete | 서버 메시지
  saveStatus = "idle", // idle | saving | saved | error
  loading = false, // 초안·서명 조회 중
  suggestion = null, // { field, text } 커서 뒤 회색 이어쓰기
  onAcceptSuggestion, // Tab·클릭으로 추천 반영
  onDismissSuggestion, // Esc로 추천 닫기
  chatMessages = [], // 옆 채팅
  chatInput = "", // 채팅 입력
  onChatInput, // 채팅 입력 수정
  onChatSend, // 채팅 전송
  chatSending = false, // 채팅 답변 대기
  onApplySubject, // 말풍선을 제목으로
  onApplyBody, // 말풍선을 본문 뒤에
}) => {
  const { t } = useTranslation();
  const quillRef = useRef(null); // ReactQuill
  const [ghostPos, setGhostPos] = useState(null); // 본문 회색 추천 좌표
  const [subjectAtEnd, setSubjectAtEnd] = useState(true); // 제목 커서가 끝일 때만 회색 추천
  const fileInputRef = useRef(null); // 숨긴 첨부 파일 input
  const formRef = useRef(form); // 최신 form. 이미지 넣을 때 읽음
  const attachmentsRef = useRef(attachments); // 최신 첨부. 콜백에서 읽음
  formRef.current = form;
  attachmentsRef.current = attachments;

  const [sourceMode, setSourceMode] = useState(false); // true면 HTML 소스 편집
  const [htmlDraft, setHtmlDraft] = useState(""); // 소스 창. data URL은 자리표시자
  const [showCc, setShowCc] = useState(() => (form.cc?.length ?? 0) > 0);
  const [showBcc, setShowBcc] = useState(() => (form.bcc?.length ?? 0) > 0);
  const [fileDrag, setFileDrag] = useState(false); // 파일을 카드 위에 끌고 있음
  const dragDepthRef = useRef(0); // 자식 enter/leave가 겹쳐도 테두리를 유지
  const inlineImagesRef = useRef([]); // 자리표시자 → 원본 data URL
  const [scheduleOpen, setScheduleOpen] = useState(false); // 예약 시각 고르는 줄
  const [scheduleAt, setScheduleAt] = useState(""); // datetime-local 값
  const busy = sending || scheduling || deleting; // 보내기·예약·초안 삭제 중에는 다른 동작 막음

  /** 다음 정시를 datetime-local 값으로 채우는 예약 시각 열기. */
  const openSchedule = () => {
    const next = new Date();
    const pad = (n) => String(n).padStart(2, "0");

    next.setHours(next.getHours() + 1, 0, 0, 0);
    setScheduleAt(
      `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}T${pad(next.getHours())}:${pad(next.getMinutes())}`
    );
    setScheduleOpen(true);
  };

  useEffect(() => {
    if ((form.cc?.length ?? 0) > 0) {
      setShowCc(true);
    }

    if ((form.bcc?.length ?? 0) > 0) {
      setShowBcc(true);
    }
  }, [form.cc, form.bcc]);

  /** 본문 data URL을 짧은 자리표시자로 접는 소스 편집 전환. */
  const openSourceView = () => {
    const { collapsed, images } = collapseDataUrls(form.body ?? "");
    inlineImagesRef.current = images;
    setHtmlDraft(collapsed);
    setSourceMode(true);
  };

  /** 소스 편집을 본문에 반영하고, 자리표시자는 원본 URL로 되돌리는 적용. */
  const handleHtmlDraftChange = (value) => {
    setHtmlDraft(value);
    onChange("body", expandDataUrls(value, inlineImagesRef.current));
  };

  /** 본문과 첨부 합이 10MB를 넘으면 막는 용량 확인. */
  const ensureWithinLimit = useCallback((nextHtml, nextAttachments) => {
    if (mailPayloadBytes(nextHtml, nextAttachments) > MAIL_MAX_BYTES) {
      alert(i18n.t("compose.attachLimit"));
      return false;
    }

    return true;
  }, []);

  /** 이미지를 본문 data URL로 넣는 삽입. */
  const insertImageFile = useCallback(
    async (file) => {
      if (!file?.type?.startsWith("image/")) {
        return;
      }

      const dataUrl = await readFileAsDataUrl(file);
      const extraHtml = `<img src="${dataUrl}">`;
      if (!ensureWithinLimit(`${formRef.current.body || ""}${extraHtml}`, attachmentsRef.current)) {
        return;
      }

      // 용량을 통과한 이미지의 커서 위치 삽입.
      const quill = quillRef.current?.getEditor?.();
      if (!quill) {
        return;
      }

      const range = quill.getSelection(true);
      const index = range ? range.index : quill.getLength();
      quill.insertEmbed(index, "image", dataUrl, "user");
      quill.setSelection(index + 1, 0, "user");
    },
    [ensureWithinLimit]
  );

  /** 툴바에서 고른 이미지 파일의 본문 삽입. */
  const imageHandler = useCallback(() => {
    const input = document.createElement("input");
    input.type="file";
    input.accept="image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (file) {
        await insertImageFile(file);
      }
    };

    input.click();
  }, [insertImageFile]);

  const modules = useMemo(
    () => ({
      toolbar: {
        container: TOOLBAR_CONTAINER,
        handlers: { image: imageHandler },
      },
      // Quill 기본 uploader가 붙여넣기·드롭 이미지를 자체 삽입해 아래 paste/drop
      // 핸들러와 겹치지 않게, 용량 검사하는 쪽만 남기는 정리.
      // (mimetypes를 비우는 방식은 Quill이 옵션을 deep merge 해서 통하지 않는다)
      uploader: { handler: () => {} },
    }),
    [imageHandler]
  );

  useEffect(() => {
    let cancelled = false;
    let root; // quill.root. cleanup에서 리스너를 뗌
    let onPaste;
    let frames = 0; // 에디터 대기 프레임. 60이면 포기
    /** Quill이 준비된 뒤 붙여넣는 이미지 삽입. */
    const tryAttach = () => {
      const quill = quillRef.current?.getEditor?.();
      if (!quill) {
        // 에디터가 없으면 다음 프레임에 다시 보는 대기.
        if (!cancelled && frames++ < 60) {
          requestAnimationFrame(tryAttach);
        }

        return;
      }

      root = quill.root;
      onPaste = (event) => {
        const file = [...(event.clipboardData?.files ?? [])].find((item) =>
          item.type.startsWith("image/")
        );
        if (!file) {
          return;
        }

        event.preventDefault();
        insertImageFile(file);
      };

      root.addEventListener("paste", onPaste);
    };

    tryAttach();

    return () => {
      cancelled = true;
      if (root && onPaste) {
        root.removeEventListener("paste", onPaste);
      }
    };
  }, [insertImageFile]);

  /** 고른 파일을 첨부 목록에 더하는 추가. */
  const addAttachmentFiles = async (files) => {
    if (files.length === 0) {
      return;
    }

    if (attachmentsRef.current.length + files.length > MAIL_MAX_ATTACHMENTS) {
      alert(i18n.t("compose.attachCount", { count: MAIL_MAX_ATTACHMENTS }));
      return;
    }

    // 용량을 더해 가며 붙이다가, 넘는 파일부터 버리는 첨부.
    const next = [...attachmentsRef.current];

    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      const item = {
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
        filename: file.name,
        contentType: file.type || "application/octet-stream",
        contentBase64: dataUrlToBase64(dataUrl),
        size: file.size,
      };

      const candidate = [...next, item];

      if (!ensureWithinLimit(formRef.current.body, candidate)) {
        return;
      }

      next.push(item);
    }

    onAttachmentsChange(next);
  };

  /** 파일 선택창에서 고른 첨부 추가. */
  const handleFilesSelected = async (event) => {
    const files = [...(event.target.files ?? [])];
    event.target.value="";
    await addAttachmentFiles(files);
  };

  /** 작성 카드 위로 파일을 끌 때의 첨부 가능 표시. */
  const handleFileDragEnter = (event) => {
    if (!hasDraggedFiles(event)) {
      return;
    }

    event.preventDefault();
    dragDepthRef.current += 1;
    setFileDrag(true);
  };

  /** 작성 카드 안에서의 드롭 허용. */
  const handleFileDragOver = (event) => {
    if (!hasDraggedFiles(event)) {
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect="copy";
  };

  /** 자식 요소를 지나도 테두리가 깜빡이지 않게 세는 드래그 깊이. */
  const handleFileDragLeave = (event) => {
    if (!hasDraggedFiles(event)) {
      return;
    }

    event.preventDefault();
    dragDepthRef.current -= 1;

    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0;
      setFileDrag(false);
    }
  };

  /** 본문 위 이미지는 삽입하고, 그 외 파일은 첨부하는 드롭. */
  const handleFileDrop = async (event) => {
    const files = [...(event.dataTransfer?.files ?? [])];

    if (files.length === 0) {
      return;
    }

    event.preventDefault();
    dragDepthRef.current = 0;
    setFileDrag(false);

    const inEditor = Boolean(event.target.closest?.(".ql-editor"));
    const imagesOnly = files.every((file) => file.type.startsWith("image/"));

    if (inEditor && imagesOnly) {
      for (const file of files) {
        await insertImageFile(file);
      }

      return;
    }

    await addAttachmentFiles(files);
  };

  const acceptGhostRef = useRef(() => {});

  /** 회색 추천을 커서 위치에 붙인 뒤 닫기. */
  const acceptGhost = (event) => {
    if (!suggestion?.text) {
      return;
    }

    if (suggestion.field === "subject") {
      const current = form.subject ?? "";
      const start = event?.target?.selectionStart ?? current.length;
      const end = event?.target?.selectionEnd ?? start;
      const next = `${current.slice(0, start)}${suggestion.text}${current.slice(end)}`;
      const caret = start + suggestion.text.length;
      const input = event?.target;

      onChange("subject", next);
      onAcceptSuggestion?.();
      window.requestAnimationFrame(() => {
        input?.setSelectionRange?.(caret, caret);
      });

      return;
    }

    const quill = quillRef.current?.getEditor?.();
    const range = quill?.getSelection(true);

    if (quill && range) {
      quill.insertText(range.index, suggestion.text, "user");
      quill.setSelection(range.index + suggestion.text.length, 0, "silent");
    }

    onAcceptSuggestion?.();
  };

  acceptGhostRef.current = acceptGhost;

  /** 본문 커서 옆에 회색 추천을 붙이는 위치 계산. */
  useEffect(() => {
    const quill = quillRef.current?.getEditor?.();

    if (!quill || suggestion?.field !== "body" || !suggestion.text || sourceMode) {
      setGhostPos(null);

      return undefined;
    }

    const place = (range = quill.getSelection()) => {
      const atEnd = range && range.index >= quill.getLength() - 1;
      const bounds = atEnd ? quill.getBounds(range.index) : null;
      const container = quill.container;

      if (!bounds || !container) {
        setGhostPos(null);

        return;
      }

      setGhostPos({
        top: container.offsetTop + bounds.top,
        left: container.offsetLeft + bounds.left,
        height: bounds.height,
      });
    };

    const handleSelection = (range) => {
      place(range);
    };

    place();
    quill.on("selection-change", handleSelection);

    return () => quill.off("selection-change", handleSelection);
  }, [suggestion, sourceMode, form.body]);

  /** Tab이면 추천 반영, Esc면 닫기. */
  useEffect(() => {
    const quill = quillRef.current?.getEditor?.();

    if (!quill) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (suggestion?.field !== "body" || !suggestion.text) {
        return;
      }

      if (event.key === "Tab") {
        const range = quill.getSelection();

        if (!range || range.index < quill.getLength() - 1) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        acceptGhostRef.current();
      }

      if (event.key === "Escape") {
        event.preventDefault();
        onDismissSuggestion?.();
      }
    };

    quill.root.addEventListener("keydown", handleKeyDown, true);

    return () => quill.root.removeEventListener("keydown", handleKeyDown, true);
  }, [suggestion, onDismissSuggestion]);

  /** 제목 커서가 끝이면 그 앞 글, 아니면 추천 숨김. */
  const subjectPrefix = (event) => {
    const value = event.target.value ?? "";
    const caret = event.target.selectionStart ?? value.length;
    const atEnd = caret === value.length;

    setSubjectAtEnd(atEnd);

    return atEnd ? value.slice(0, caret) : false;
  };

  /** 제목에서 Tab이면 추천 반영. */
  const handleSubjectKeyDown = (event) => {
    if (suggestion?.field !== "subject" || !suggestion.text) {
      return;
    }

    if (event.key === "Tab") {
      const value = event.target.value ?? "";

      if ((event.target.selectionStart ?? 0) !== value.length) {
        return;
      }

      event.preventDefault();
      acceptGhost(event);
    }

    if (event.key === "Escape") {
      onDismissSuggestion?.();
    }
  };

  /** 첨부 칩 삭제. */
  const removeAttachment = (id) => {
    onAttachmentsChange(attachments.filter((item) => item.id !== id));
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" /> {t("common.loading")}
      </div>
    );
  }

  return (
    <>

      {/* 발송·불러오기 오류 */}
      {error === "google" && (
        <Alert variant="warning" className="mb-3">
          {t("compose.google")}
        </Alert>
      )}
      {error && error !== "google" && (
        <Alert variant="danger" className="mb-3">
          {error === "generic"
            ? t("compose.sendFailed")
            : error === "load"
              ? t("compose.loadFailed")
              : error === "delete"
                ? t("compose.deleteFailed")
                : error}
        </Alert>
      )}

      <div className="mail-compose-layout">
      <div className="mail-compose-main">
      <Card
        className = {`mail-compose-card${fileDrag ? " mail-compose-drop-active" : ""}`}
        onDragEnter = {handleFileDragEnter}
        onDragOver = {handleFileDragOver}
        onDragLeave = {handleFileDragLeave}
        onDrop = {handleFileDrop}
      >

        {/* 제목·초안 삭제 */}
        <Card.Header className="d-flex justify-content-between align-items-center">
          <span>{title || t("compose.new")}</span>
          {onDelete && (
            <Button
              type="button"
              variant="outline-danger"
              size="sm"
              disabled = {busy}
              onClick = {onDelete}
            >
              {t("common.delete")}
            </Button>
          )}
        </Card.Header>
        <Card.Body>
        <Form onSubmit = {onSubmit}>

          {/* 받는 사람·참조·숨은참조 */}
          <MailRecipientField
            id="mailTo" // input id
            label = {t("compose.to")} // 필드 이름
            values = {form.to} // 칩으로 확정된 주소
            onChange = {(value) => onChange("to", value)} // 칩 목록 수정
            onSuggest = {onSuggest} // 주소록·최근 수신자 조회
            placeholder = {t("compose.to")} // 입력칸 안내
            required // 받는 사람만 필수
            trailing = { // 참조·숨은참조 버튼
              !showCc || !showBcc ? (
                <>
                  {!showCc && (
                    <Button
                      type="button"
                      variant="link"
                      onClick = {() => setShowCc(true)}
                    >
                      {t("compose.cc")}
                    </Button>
                  )}
                  {!showBcc && (
                    <Button
                      type="button"
                      variant="link"
                      onClick = {() => setShowBcc(true)}
                    >
                      {t("compose.bcc")}
                    </Button>
                  )}
                </>
              ) : null
            }
          />
          {showCc && (
            <MailRecipientField
              id="mailCc" // input id
              label = {t("compose.cc")} // 필드 이름
              values = {form.cc} // 칩으로 확정된 주소
              onChange = {(value) => onChange("cc", value)} // 칩 목록 수정
              onSuggest = {onSuggest} // 주소록·최근 수신자 조회
              placeholder = {t("compose.cc")} // 입력칸 안내
            />
          )}
          {showBcc && (
            <MailRecipientField
              id="mailBcc" // input id
              label = {t("compose.bcc")} // 필드 이름
              values = {form.bcc} // 칩으로 확정된 주소
              onChange = {(value) => onChange("bcc", value)} // 칩 목록 수정
              onSuggest = {onSuggest} // 주소록·최근 수신자 조회
              placeholder = {t("compose.bcc")} // 입력칸 안내
            />
          )}

          {/* 제목 */}
          <Form.Group className="mb-3" controlId="mailSubject">
            <Form.Label>{t("compose.subject")}</Form.Label>
            <div className="mail-subject-suggest">
              {suggestion?.field === "subject" && suggestion.text && subjectAtEnd && (
                <div className="mail-subject-ghost" aria-hidden="true">
                  <span className="is-typed">{form.subject}</span>
                  <span className="is-hint">{suggestion.text}</span>
                </div>
              )}
              <Form.Control
                type="text"
                placeholder = {t("compose.subject")}
                value = {form.subject}
                onChange = {(e) => onChange("subject", e.target.value, subjectPrefix(e))}
                onSelect = {(e) => onChange("subject", e.target.value, subjectPrefix(e))}
                onKeyDown = {handleSubjectKeyDown}
                required
              />
            </div>
            {suggestion?.field === "subject" && suggestion.text && subjectAtEnd && (
              <Form.Text muted>{t("compose.tabHint")}</Form.Text>
            )}
          </Form.Group>

          {/* 본문 */}
          <Form.Group className="mb-3" controlId="mailBody">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <Form.Label className="mb-0">{t("compose.body")}</Form.Label>
              <ButtonGroup
                size="sm"
                className="mail-compose-modes"
                aria-label = {t("compose.editMode")}
              >
                <Button
                  type="button"
                  variant="outline-secondary"
                  active = {!sourceMode}
                  aria-pressed = {!sourceMode}
                  title = {t("compose.editor")}
                  onClick = {() => setSourceMode(false)}
                >
                  <RichTextIcon />
                  <span className="visually-hidden">{t("compose.editor")}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline-secondary"
                  active = {sourceMode}
                  aria-pressed = {sourceMode}
                  title = {t("compose.htmlSource")}
                  onClick = {openSourceView}
                >
                  <SourceIcon />
                  <span className="visually-hidden">{t("compose.htmlSource")}</span>
                </Button>
              </ButtonGroup>
            </div>

            {/* 탭을 오가도 Quill을 다시 마운트하지 않는 숨김 */}
            <div className = {sourceMode ? "d-none" : "mail-compose-editor-wrap"}>
              <ReactQuill
                ref = {quillRef}
                theme="snow"
                className="mail-compose-editor"
                value = {form.body}
                onChange = {(html, _delta, source, editor) => {
                  if (source !== "user") {
                    onChange("body", html, null);

                    return;
                  }

                  const range = editor?.getSelection?.();
                  const length = editor?.getLength?.() ?? 1;
                  const atEnd = !range || range.index >= length - 1;
                  const prefix = atEnd
                    ? editor.getText(0, range ? range.index : length - 1)
                    : false;

                  onChange("body", html, prefix);
                }}
                modules = {modules}
                placeholder = {t("compose.bodyPlaceholder")}
              />
              {ghostPos && suggestion?.field === "body" && suggestion.text && (
                <button
                  type="button"
                  className="mail-compose-inline-ghost"
                  style = {{ top: ghostPos.top, left: ghostPos.left, height: ghostPos.height }}
                  onMouseDown = {(event) => {
                    event.preventDefault();
                    acceptGhost();
                  }}
                >
                  {suggestion.text}
                </button>
              )}
            </div>
            {sourceMode && (
              <>
                <Form.Control
                  as="textarea"
                  className="mail-compose-source"
                  value = {htmlDraft}
                  onChange = {(e) => handleHtmlDraftChange(e.target.value)}
                  spellCheck = {false}
                  placeholder = {t("compose.htmlPlaceholder")}
                />
                {inlineImagesRef.current.length > 0 && (
                  <Form.Text muted>
                    {t("compose.imageHint")}
                  </Form.Text>
                )}
              </>
            )}
          </Form.Group>

          {/* 첨부 */}
          <div className="mail-compose-attachments mb-3">
            <input
              ref = {fileInputRef}
              type="file"
              multiple
              hidden
              onChange = {handleFilesSelected}
            />
            <Button
              type="button"
              variant="outline-secondary"
              size="sm"
              onClick = {() => fileInputRef.current?.click()}
            >
              {t("compose.attach")}
            </Button>
            <span className="small text-muted ms-2">
              {fileDrag ? t("compose.drop") : t("compose.dropHint")}
            </span>
            {attachments.length > 0 && (
              <ul className="mail-attachment-list mt-2 mb-0">
                {attachments.map((item) => (
                  <li key = {item.id} className="mail-attachment-item">
                    <span className="mail-attachment-name">{item.filename}</span>
                    <span className="mail-attachment-size text-muted">
                      {formatBytes(item.size)}
                    </span>
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      className="p-0"
                      onClick = {() => removeAttachment(item.id)}
                    >
                      {t("common.delete")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 예약 시각 고르기 */}
          {scheduleOpen && (
            <div className="d-flex align-items-center flex-wrap gap-2 mb-3">
              <Form.Control
                type="datetime-local"
                className="w-auto"
                value = {scheduleAt}
                disabled = {busy}
                onChange = {(e) => setScheduleAt(e.target.value)}
              />
              <Button
                type="button"
                variant="primary"
                disabled = {busy || !scheduleAt}
                onClick = {() => onSchedule(scheduleAt)}
              >
                {scheduling ? t("compose.scheduling") : t("compose.scheduleSubmit")}
              </Button>
              <Button
                type="button"
                variant="outline-secondary"
                disabled = {scheduling}
                onClick = {() => setScheduleOpen(false)}
              >
                {t("common.close")}
              </Button>
            </div>
          )}

          {/* 보내기·예약·취소·임시저장 상태 */}
          <div className="d-flex align-items-center gap-2">
            <Button type="submit" variant="primary" disabled = {busy}>
              {sending ? t("compose.sending") : t("compose.send")}
            </Button>
            {!scheduleOpen && (
              <Button
                type="button"
                variant="outline-primary"
                disabled = {busy}
                onClick = {openSchedule}
              >
                {t("compose.schedule")}
              </Button>
            )}
            <Button type="button" variant="outline-secondary" disabled = {deleting || scheduling} onClick = {onCancel}>
              {t("common.cancel")}
            </Button>
            {saveStatus === "saving" && (
              <span className="small text-muted">{t("compose.saving")}</span>
            )}
            {saveStatus === "saved" && (
              <span className="small text-muted">{t("compose.saved")}</span>
            )}
            {saveStatus === "error" && (
              <span className="small text-danger">{t("compose.saveFailed")}</span>
            )}
          </div>
        </Form>
        </Card.Body>
      </Card>
      </div>

      {/* 옆 채팅 */}
      <MailComposeChat
        messages = {chatMessages}
        input = {chatInput}
        onInput = {onChatInput}
        onSend = {onChatSend}
        sending = {chatSending}
        onApplySubject = {onApplySubject}
        onApplyBody = {onApplyBody}
      />
      </div>
    </>
  );
};

export default MailCompose;
