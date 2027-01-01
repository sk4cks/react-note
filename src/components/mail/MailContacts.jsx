/** 주소록(연락처·그룹·공유) 화면. */
import { Alert, Button, Form, ListGroup, Nav, Spinner, Tab, Tabs } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import MailGroupMemberField, { contactKey } from "./MailGroupMemberField";

/** 왼쪽 목록에 쓸 소유/공유 한 줄. */
const groupCaption = (group, t) => {
  if (group.owned) {
    return t("contacts.myGroup");
  }

  const from = group.sharedByUserId || group.ownerUserId;
  const prefix = from ? t("contacts.sharedBy", { name: from }) : t("contacts.shared");
  if (group.permission === "WRITE") {
    return `${prefix} · ${t("contacts.canEdit")}`;
  }

  return `${prefix} · ${t("contacts.readOnly")}`;
};

const MailContacts = ({
  loading, // 연락처·그룹 조회 중
  error, // 실패 메시지
  onCloseError, // 오류 알림 닫기
  tab, // contacts | groups
  onTab, // 연락처·그룹 탭 이동
  contactForm, // 연락처 추가 입력
  onContactFormChange, // 연락처 폼 한 칸 수정
  onCreateContact, // 개인 연락처 추가
  contacts, // 개인 연락처와 계정
  onDeleteContact, // 개인 연락처 삭제
  groupName, // 새 그룹 이름
  onGroupNameChange, // 새 그룹 이름 수정
  onCreateGroup, // 그룹 생성
  groups, // 내 그룹과 공유받은 그룹
  selectedGroupId, // 고른 그룹 id
  onSelectGroup, // 그룹 선택
  selectedGroup, // 고른 그룹 상세
  groupPanelTab, // members | share | info
  onGroupPanelTab, // 멤버·공유·정보 탭 이동
  canWrite, // 멤버·공유 수정 가능
  draftMembers, // 저장 전 멤버 칩
  onDraftMembersChange, // 멤버 칩 수정
  membersDirty, // 저장 안 한 멤버 변경
  savingMembers, // 멤버 저장 중
  onSaveMembers, // 멤버 저장
  shareUserId, // 공유할 USER_ID
  onShareUserIdChange, // 공유 대상 수정
  sharePermission, // READ | WRITE
  onSharePermissionChange, // 공유 권한 수정
  onShare, // 공유 추가
  shares, // 이 그룹의 공유 목록
  myUserId, // 내 USER_ID. 나가기 구분
  permissionLabel, // 권한 표시 문구
  onChangeSharePermission, // 목록에서 권한 수정
  onRevoke, // 공유 회수 또는 나가기
  renameDraft, // 그룹 이름 수정 입력
  onRenameDraftChange, // 그룹 이름 수정
  savingName, // 이름 저장 중
  onRenameGroup, // 그룹 이름 저장
  onDeleteGroup, // 그룹 삭제
}) => {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" /> {t("contacts.loading")}
      </div>
    );
  }

  return (
    <div>

      {/* 제목과 오류 */}
      <h5 className="mb-3">{t("contacts.title")}</h5>
      {error && (
        <Alert variant="danger" className="mb-3" onClose = {onCloseError} dismissible>
          {error}
        </Alert>
      )}
      <Tabs activeKey = {tab} onSelect = {(key) => onTab(key || "contacts")} className="mb-3">

        {/* 연락처 탭 */}
        <Tab eventKey="contacts" title = {t("contacts.tabContacts")}>
          <Form onSubmit = {onCreateContact} className="row g-2 mb-3">
            <div className="col-md-4">
              <Form.Control
                placeholder = {t("contacts.name")}
                value = {contactForm.displayName}
                onChange = {(e) => onContactFormChange("displayName", e.target.value)}
              />
            </div>
            <div className="col-md-5">
              <Form.Control
                type="email"
                placeholder = {t("contacts.externalEmail")}
                value = {contactForm.email}
                onChange = {(e) => onContactFormChange("email", e.target.value)}
                required
              />
            </div>
            <div className="col-md-3">
              <Button type="submit" className="w-100">
                {t("contacts.add")}
              </Button>
            </div>
          </Form>
          <p className="small text-muted mb-2">
            {t("contacts.accountHint")}
          </p>
          <ListGroup>
            {contacts.map((contact) => (
              <ListGroup.Item
                key = {contactKey(contact)}
                className="d-flex justify-content-between align-items-center"
              >
                <div>
                  <div className="fw-semibold">
                    {contact.displayName || contact.email}
                    {contact.fromAccount ? (
                      <span className="badge text-bg-secondary ms-2">{t("contacts.account")}</span>
                    ) : null}
                  </div>
                  {contact.displayName ? (
                    <div className="small text-muted">{contact.email}</div>
                  ) : null}
                </div>
                {!contact.fromAccount && (
                  <Button
                    size="sm"
                    variant="outline-danger"
                    onClick = {() => onDeleteContact(contact.id)}
                  >
                    {t("common.delete")}
                  </Button>
                )}
              </ListGroup.Item>
            ))}
            {contacts.length === 0 && (
              <ListGroup.Item className="text-muted">{t("contacts.empty")}</ListGroup.Item>
            )}
          </ListGroup>
        </Tab>

        {/* 그룹·공유 탭 */}
        <Tab eventKey="groups" title = {t("contacts.tabGroups")}>
          <Form onSubmit = {onCreateGroup} className="d-flex gap-2 mb-3">
            <Form.Control
              placeholder = {t("contacts.groupName")}
              value = {groupName}
              onChange = {(e) => onGroupNameChange(e.target.value)}
              required
            />
            <Button type="submit">{t("contacts.createGroup")}</Button>
          </Form>
          <div className="row g-3">

            {/* 그룹 목록 */}
            <div className="col-md-4">
              <ListGroup>
                {groups.map((group) => (
                  <ListGroup.Item
                    key = {group.id}
                    action
                    active = {group.id === selectedGroupId}
                    onClick = {() => onSelectGroup(group.id)}
                  >
                    <div className="fw-semibold">{group.name}</div>
                    <div className="small">{groupCaption(group, t)}</div>
                  </ListGroup.Item>
                ))}
                {groups.length === 0 && (
                  <ListGroup.Item className="text-muted">{t("contacts.noGroups")}</ListGroup.Item>
                )}
              </ListGroup>
            </div>

            {/* 고른 그룹 */}
            <div className="col-md-8">
              {!selectedGroup ? (
                <p className="text-muted">{t("contacts.pickGroup")}</p>
              ) : (
                <>
                  <div className="mb-3 border-bottom">
                    <Nav
                      variant="tabs"
                      activeKey = {groupPanelTab}
                      onSelect = {(key) => onGroupPanelTab(key || "members")}
                      className="border-bottom-0 mb-0"
                    >
                      <Nav.Item>
                        <Nav.Link eventKey="members">{t("contacts.members")}</Nav.Link>
                      </Nav.Item>
                      <Nav.Item>
                        <Nav.Link eventKey="share">{t("contacts.shareTab")}</Nav.Link>
                      </Nav.Item>
                      <Nav.Item>
                        <Nav.Link eventKey="info">{t("contacts.info")}</Nav.Link>
                      </Nav.Item>
                    </Nav>
                  </div>

                  {/* 멤버 */}
                  {groupPanelTab === "members" && (
                    <>
                      <MailGroupMemberField
                        members = {canWrite ? draftMembers : selectedGroup.members ?? []} // 칩으로 올라간 멤버
                        candidates = {contacts} // 고를 수 있는 연락처
                        readOnly = {!canWrite} // 공유받은 읽기 전용
                        onChange = {onDraftMembersChange} // 멤버 칩 수정
                      />
                      {canWrite && (
                        <Button
                          disabled = {!membersDirty || savingMembers}
                          onClick = {onSaveMembers}
                        >
                          {savingMembers ? t("contacts.savingMembers") : t("contacts.saveMembers")}
                        </Button>
                      )}
                    </>
                  )}

                  {/* 공유 */}
                  {groupPanelTab === "share" && (
                    <>
                      {canWrite && (
                        <Form onSubmit = {onShare} className="row g-2 mb-3">
                          <div className="col-md-5">
                            <Form.Control
                              placeholder = {t("contacts.shareUserId")}
                              value = {shareUserId}
                              onChange = {(e) => onShareUserIdChange(e.target.value)}
                              required
                            />
                          </div>
                          <div className="col-md-3">
                            <Form.Select
                              value = {sharePermission}
                              onChange = {(e) => onSharePermissionChange(e.target.value)}
                            >
                              <option value="READ">{t("contacts.read")}</option>
                              <option value="WRITE">{t("contacts.write")}</option>
                            </Form.Select>
                          </div>
                          <div className="col-md-4">
                            <Button type="submit" className="w-100">
                              {t("contacts.share")}
                            </Button>
                          </div>
                        </Form>
                      )}
                      <ListGroup>
                        {selectedGroup.ownerUserId && (
                          <ListGroup.Item>
                            {selectedGroup.ownerUserId} · {t("contacts.owner")}
                          </ListGroup.Item>
                        )}
                        {shares.map((share) => (
                          <ListGroup.Item
                            key = {share.id}
                            className="d-flex justify-content-between align-items-center gap-2"
                          >
                            <div className="d-flex align-items-center gap-2 min-w-0">
                              <span>{share.sharedWithUserId}</span>
                              {canWrite && share.sharedWithUserId !== myUserId ? (
                                <Form.Select
                                  size="sm"
                                  style = {{ width: "5.5rem" }}
                                  value = {share.permission}
                                  onChange = {(e) =>
                                    onChangeSharePermission(share, e.target.value)
                                  }
                                >
                                  <option value="READ">{t("contacts.read")}</option>
                                  <option value="WRITE">{t("contacts.write")}</option>
                                </Form.Select>
                              ) : (
                                <span className="text-muted">
                                  · {permissionLabel(share.permission)}
                                </span>
                              )}
                            </div>
                            {(canWrite || share.sharedWithUserId === myUserId) && (
                              <Button
                                size="sm"
                                variant="outline-secondary"
                                onClick = {() => onRevoke(share.id)}
                              >
                                {t("contacts.revoke")}
                              </Button>
                            )}
                          </ListGroup.Item>
                        ))}
                        {!selectedGroup.ownerUserId && shares.length === 0 && (
                          <ListGroup.Item className="text-muted">
                            {t("contacts.noShares")}
                          </ListGroup.Item>
                        )}
                      </ListGroup>
                    </>
                  )}

                  {/* 정보 */}
                  {groupPanelTab === "info" && (
                    <>
                      {selectedGroup.owned ? (
                        <Form onSubmit = {onRenameGroup} className="mb-4">
                          <Form.Label>{t("contacts.groupNameLabel")}</Form.Label>
                          <div className="d-flex gap-2">
                            <Form.Control
                              value = {renameDraft}
                              onChange = {(e) => onRenameDraftChange(e.target.value)}
                              required
                              maxLength = {120}
                              disabled = {savingName}
                            />
                            <Button
                              type="submit"
                              className="flex-shrink-0"
                              disabled = {
                                savingName ||
                                !renameDraft.trim() ||
                                renameDraft.trim() === selectedGroup.name
                              }
                            >
                              {savingName ? t("contacts.savingMembers") : t("common.save")}
                            </Button>
                          </div>
                        </Form>
                      ) : (
                        <div className="mb-4">
                          <div className="text-muted small">{t("contacts.groupNameLabel")}</div>
                          <div className="fw-semibold">{selectedGroup.name}</div>
                        </div>
                      )}
                      {selectedGroup.ownerUserId && (
                        <div className="mb-4">
                          <div className="text-muted small">{t("contacts.owner")}</div>
                          <div>{selectedGroup.ownerUserId}</div>
                        </div>
                      )}
                      <div className="mb-4">
                        <div className="text-muted small">{t("contacts.permission")}</div>
                        <div>{groupCaption(selectedGroup, t)}</div>
                      </div>
                      {selectedGroup.owned && (
                        <>
                          <hr />
                          <Button variant="outline-danger" onClick = {onDeleteGroup}>
                            {t("contacts.deleteGroup")}
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </Tab>
      </Tabs>
    </div>
  );
};

export default MailContacts;
