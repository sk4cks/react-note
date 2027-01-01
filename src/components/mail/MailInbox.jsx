/** 아래로 내리면 이어 불러오는 메일 목록. */
import { Alert, Button, Form, ListGroup, OverlayTrigger, Spinner, Tooltip } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { formatMailDate, formatScheduleDate } from "../../temp_data/mailData";
import { translateLocaleCode } from "../../utils/apiError";

/** 휴지통에서 편지함으로 되돌리는 목록 줄 복원 아이콘. */
const RestoreIcon = () => {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M19 3H4.99C3.88 3 3 3.9 3 5v14c0 1.1.88 2 1.99 2H19c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 12h-4c0 1.66-1.35 3-3 3s-3-1.34-3-3H4.99V5H19v10zm-3-5h-2V7h-4v3H8l4 4 4-4z"
      />
    </svg>
  );
};

/** 목록 줄 삭제 아이콘. Gmail 휴지통과 같은 윤곽. */
const TrashIcon = () => {
  return (
    <svg width="20" height="20" viewBox="0 -960 960 960" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"
      />
    </svg>
  );
};

const MailInbox = ({
  loading, // 첫 페이지 조회 중
  error, // google | generic | delete | restore
  onGoogleLogin, // Gmail 미연동 때 다시 로그인
  folder = "inbox", // 지금 보는 편지함
  messages = [], // 화면에 그릴 메일
  selectedIds = [], // 체크된 메일 id
  onToggle, // 한 통 체크
  onToggleAll, // 보이는 메일 전체 체크
  onDeleteOne, // 한 통 삭제
  onDeleteSelected, // 체크한 메일 삭제
  onRestoreOne, // 한 통 복원
  onRestoreSelected, // 체크한 메일 복원
  deleting = false, // 삭제·복원 요청 중
  onSelect, // 한 통을 열어 상세·초안 이동
  loadMoreRef, // 목록 맨 아래. 보이면 다음 페이지
  hasMore, // 다음 페이지 있음
  loadingMore, // 다음 페이지 조회 중
}) => {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" /> {t("inbox.loading")}
      </div>
    );
  }

  if (error === "google") {
    return (
      <Alert variant="warning">
        {t("inbox.google")}
        <div className="mt-2">
          <button type="button" className="btn btn-sm btn-primary" onClick = {onGoogleLogin}>
            {t("inbox.googleLogin")}
          </button>
        </div>
      </Alert>
    );
  }

  if (error === "generic") {
    return <Alert variant="danger">{t("inbox.loadFailed")}</Alert>;
  }

  if (messages.length === 0) {
    return <p className="text-muted text-center py-5">{t("inbox.empty")}</p>;
  }

  const allSelected = selectedIds.length > 0 && selectedIds.length === messages.length;

  return (
    <>

      {/* 삭제·복원 실패 */}
      {error === "delete" && (
        <Alert variant="danger" className="mb-2">
          {t("inbox.deleteFailed")}
        </Alert>
      )}
      {error === "restore" && (
        <Alert variant="danger" className="mb-2">
          {t("inbox.restoreFailed")}
        </Alert>
      )}

      {/* 선택 막대 */}
      <div className="d-flex align-items-center gap-2 mb-2">
        <Form.Check
          className="mail-select-check"
          checked = {allSelected}
          onChange = {onToggleAll}
          aria-label = {t("inbox.selectAll")}
          label = {selectedIds.length > 0 ? t("inbox.selected", { count: selectedIds.length }) : t("inbox.selectAll")}
        />
        {selectedIds.length > 0 && folder === "trash" && (
          <Button
            type="button"
            size="sm"
            variant="outline-secondary"
            disabled = {deleting}
            onClick = {onRestoreSelected}
          >
            {t("inbox.restoreSelected")}
          </Button>
        )}
        {selectedIds.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="outline-danger"
            disabled = {deleting}
            onClick = {onDeleteSelected}
          >
            {folder === "trash" ? t("inbox.deleteSelectedForever") : t("inbox.deleteSelected")}
          </Button>
        )}
      </div>

      {/* 메일 줄 */}
      <ListGroup>
        {messages.map((msg) => (
          <ListGroup.Item
            key = {msg.id}
            action
            onClick = {() => onSelect(msg.id)}
            className = {`mail-list-item ${msg.unread ? "mail-unread" : "mail-read"}`}
          >
            <div className="d-flex align-items-start gap-2">
              <Form.Check
                className="mail-select-check mt-1"
                checked = {selectedIds.includes(msg.id)}
                aria-label = {t("inbox.selectMail")}
                onClick = {(event) => event.stopPropagation()}
                onChange = {() => onToggle(msg.id)}
              />
              <div className="mail-list-main flex-grow-1">
                <div className="d-flex justify-content-between align-items-center gap-2">
                  <span className="mail-from text-truncate">
                    {folder === "sent" || folder === "draft" || folder === "scheduled"
                      ? (msg.to?.trim() || t("inbox.noRecipient"))
                      : msg.from}
                  </span>
                  <div className="mail-list-aside">
                    <small className="mail-date text-muted">
                      {folder === "scheduled" ? formatScheduleDate(msg.date) : formatMailDate(msg.date)}
                    </small>
                    {folder === "trash" && (
                      <OverlayTrigger
                        placement="left"
                        container = {document.body}
                        popperConfig = {{ strategy: "fixed" }}
                        delay = {{ show: 200, hide: 0 }}
                        overlay = {<Tooltip>{t("inbox.restore")}</Tooltip>}
                      >
                        <Button
                          type="button"
                          variant="link"
                          size="sm"
                          className="mail-row-restore"
                          aria-label = {t("inbox.restore")}
                          disabled = {deleting}
                          onClick = {(event) => {
                            event.stopPropagation();
                            onRestoreOne(msg.id);
                          }}
                        >
                          <RestoreIcon />
                        </Button>
                      </OverlayTrigger>
                    )}
                    <OverlayTrigger
                      placement="left"
                      container = {document.body}
                      popperConfig = {{ strategy: "fixed" }}
                      delay = {{ show: 200, hide: 0 }}
                      overlay = {<Tooltip>{folder === "trash" ? t("inbox.deleteForever") : t("common.delete")}</Tooltip>}
                    >
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        className="mail-row-delete"
                        aria-label = {folder === "trash" ? t("inbox.deleteForever") : t("common.delete")}
                        disabled = {deleting}
                        onClick = {(event) => {
                          event.stopPropagation();
                          onDeleteOne(msg.id);
                        }}
                      >
                        <TrashIcon />
                      </Button>
                    </OverlayTrigger>
                  </div>
                </div>
                <div className="mail-subject text-truncate">{msg.subject}</div>
                <div className="mail-preview text-muted text-truncate small">
                  {folder === "scheduled" && msg.localeCode
                    ? translateLocaleCode(msg.localeCode, msg.localeArgs)
                    : msg.preview}
                </div>
              </div>
            </div>
          </ListGroup.Item>
        ))}
        {hasMore && (
          <div ref = {loadMoreRef} className="mail-load-more text-center py-3">
            {loadingMore && <Spinner animation="border" size="sm" />}
          </div>
        )}
      </ListGroup>
    </>
  );
};

export default MailInbox;
