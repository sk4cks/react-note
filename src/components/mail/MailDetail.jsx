import { useEffect, useState } from "react";
import { Alert, Button, Card, Spinner } from "react-bootstrap";
import { formatBytes } from "@/utils/mailAttachment";
import MailHtmlBody from "./MailHtmlBody";
import MailPlainBody from "./MailPlainBody";

/** 상세 더보기 메뉴를 여는 세로 점 아이콘. */
const MoreIcon = () => {
  return (
    <svg width="20" height="20" viewBox="0 -960 960 960" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M480-160q-33 0-56.5-23.5T400-240q0-33 23.5-56.5T480-320q33 0 56.5 23.5T560-240q0 33-23.5 56.5T480-160Zm0-240q-33 0-56.5-23.5T400-480q0-33 23.5-56.5T480-560q33 0 56.5 23.5T560-480q0 33-23.5 56.5T480-400Zm0-240q-33 0-56.5-23.5T400-720q0-33 23.5-56.5T480-800q33 0 56.5 23.5T560-720q0 33-23.5 56.5T480-640Z"
      />
    </svg>
  );
};

/** 더보기 메뉴의 다운로드 아이콘. */
const DownloadIcon = () => {
  return (
    <svg width="18" height="18" viewBox="0 -960 960 960" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M480-320 280-520l56-58 104 104v-326h80v326l104-104 56 58-200 200ZM240-160q-33 0-56.5-23.5T160-240v-120h80v120h480v-120h80v120q0 33-23.5 56.5T720-160H240Z"
      />
    </svg>
  );
};

/** 메일 한 통(제목·본문·첨부). */
const MailDetail = ({
  loading, // 본문 조회 중
  error, // google | generic | delete | restore
  onGoogleLogin, // Gmail 미연동 때 다시 로그인
  message, // 제목·본문·첨부
  onBack, // 목록으로
  onReply, // 답장 작성
  onReplyAll, // 전체 답장
  onForward, // 전달
  onDownloadEml, // 원본 .eml 다운로드
  onDelete, // 삭제
  onCancelSchedule, // 예약편지함 > 예약 취소
  onRestore, // 휴지통에서 복원
  deleting = false, // 삭제·복원 요청 중
  forwarding = false, // 전달 준비 중
  replyAllReady = true, // 내 메일 주소 조회 후 전체 답장
  folder = "inbox", // 이 메일이 있던 편지함
  onDownloadAttachment, // 첨부 다운로드
}) => {
  const [moreOpen, setMoreOpen] = useState(false); // 더보기 메뉴 열림

  /** 더보기 메뉴가 열린 동안 바깥 클릭으로 닫기. */
  useEffect(() => {
    if (!moreOpen) {
      return;
    }

    const close = () => setMoreOpen(false);
    document.addEventListener("click", close);

    return () => document.removeEventListener("click", close);
  }, [moreOpen]);

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" /> 메일 불러오는 중...
      </div>
    );
  }

  if (error === "google") {
    return (
      <Alert variant="warning">
        Gmail 연동이 필요합니다.
        <div className="mt-2">
          <button type="button" className="btn btn-sm btn-primary" onClick = {onGoogleLogin}>
            Google로 로그인
          </button>
        </div>
      </Alert>
    );
  }

  if (error === "generic") {
    return <Alert variant="danger">메일을 불러오지 못했습니다.</Alert>;
  }

  if (!message) {
    return null;
  }

  const attachments = message.attachments ?? [];
  const busy = deleting || forwarding; // 삭제·복원·전달 중에는 다른 동작 막음
  const scheduled = folder === "scheduled"; // 예약편지함은 답장·전달·원본 없음

  return (
    <>

      {/* 삭제·복원 실패 */}
      {error === "delete" && (
        <Alert variant="danger" className="mb-2">
          메일을 삭제하지 못했습니다.
        </Alert>
      )}
      {error === "restore" && (
        <Alert variant="danger" className="mb-2">
          메일을 되돌리지 못했습니다.
        </Alert>
      )}

      {/* 예약편지함 > 발송 중·발송 실패 */}
      {scheduled && message.preview && (
        <Alert variant="warning" className="mb-2">
          {message.preview}
        </Alert>
      )}

      <Card>

        {/* 목록·예약 취소·복원·삭제·답장·전체 답장·전달·더보기 */}
        <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <Button variant="outline-secondary" size="sm" disabled = {busy} onClick = {onBack}>
            ← 목록
          </Button>
          <div className="d-flex gap-2">
            {scheduled && (
              <Button
                variant="outline-secondary"
                size="sm"
                disabled = {busy}
                onClick = {onCancelSchedule}
              >
                예약 취소
              </Button>
            )}
            {folder === "trash" && (
              <Button
                variant="outline-secondary"
                size="sm"
                disabled = {busy}
                onClick = {onRestore}
              >
                복원
              </Button>
            )}
            <Button
              variant="outline-danger"
              size="sm"
              disabled = {busy}
              onClick = {onDelete}
            >
              {folder === "trash" ? "완전히 삭제" : "삭제"}
            </Button>
            {folder !== "trash" && !scheduled && (
              <>
                <Button variant="outline-primary" size="sm" disabled = {busy} onClick = {onReply}>
                  답장
                </Button>
                <Button
                  variant="outline-primary"
                  size="sm"
                  disabled = {busy || !replyAllReady}
                  onClick = {onReplyAll}
                >
                  전체 답장
                </Button>
                <Button
                  variant="outline-primary"
                  size="sm"
                  disabled = {busy}
                  onClick = {onForward}
                >
                  전달
                </Button>
              </>
            )}
            {!scheduled && (
              <div className="position-relative">
                <button
                  type="button"
                  className="btn btn-sm btn-link text-secondary p-1 d-inline-flex"
                  aria-label="더보기"
                  disabled = {busy}
                  onClick = {(e) => {
                    e.stopPropagation();
                    setMoreOpen((open) => !open);
                  }}
                >
                  <MoreIcon />
                </button>
                {moreOpen && (
                  <div
                    className="position-absolute end-0 mt-1 bg-white border rounded shadow-sm p-1 text-nowrap"
                    style = {{ zIndex: 20 }}
                  >
                    <button
                      type="button"
                      className="dropdown-item d-flex align-items-center gap-2 rounded px-3 py-2"
                      onClick = {(e) => {
                        e.stopPropagation();
                        setMoreOpen(false);
                        onDownloadEml();
                      }}
                    >
                      <DownloadIcon />
                      메일 다운로드 (.eml)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card.Header>

        <Card.Body>

          {/* 제목과 수신 정보 */}
          <h5 className="mb-3">{message.subject}</h5>
          <div className="mail-meta text-muted small mb-3">
            {!scheduled && (
              <div>
                <strong>보낸 사람:</strong> {message.from} &lt;{message.fromEmail}&gt;
              </div>
            )}
            <div>
              <strong>받는 사람:</strong> {message.to}
            </div>
            {message.cc ? (
              <div>
                <strong>참조:</strong> {message.cc}
              </div>
            ) : null}
            {(message.folder === "sent" || scheduled) && message.bcc ? (
              <div>
                <strong>숨은 참조:</strong> {message.bcc}
              </div>
            ) : null}
            <div>
              <strong>{scheduled ? "예약 시각" : "날짜"}:</strong>{" "}
              {new Date(message.date).toLocaleString("ko-KR")}
            </div>
          </div>
          <hr />

          {/* 본문 */}
          {message.bodyContentType === "text/html" ? (
            <MailHtmlBody
              html = {message.body} // 원본 HTML
              className="mail-body-html" // 본문 클래스
            />
          ) : (
            <MailPlainBody
              text = {message.body} // 원문
              className="mail-body" // 본문 클래스
            />
          )}

          {/* 첨부 */}
          {attachments.length > 0 && (
            <>
              <hr />
              <div className="mail-attachment-section">
                <div className="fw-semibold small mb-2">
                  첨부파일 {attachments.length}개
                </div>
                <ul className="mail-attachment-list mb-0">
                  {attachments.map((attachment) => (
                    <li key = {attachment.id} className="mail-attachment-item">
                      <span className="mail-attachment-name">
                        {attachment.filename}
                      </span>
                      <span className="mail-attachment-size text-muted">
                        {formatBytes(attachment.size)}
                      </span>
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        className="p-0"
                        disabled = {busy}
                        onClick = {() => onDownloadAttachment(attachment)}
                      >
                        다운로드
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </Card.Body>
      </Card>
    </>
  );
};

export default MailDetail;
