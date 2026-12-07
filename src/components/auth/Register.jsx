import { Button, Form, Container, InputGroup } from "react-bootstrap";
import { Link } from "react-router-dom";

/** 로컬 회원가입 폼. */
const RegisterForm = ({
  userInfo, // 아이디·비밀번호·확인
  setUserInfo, // 입력 수정
  handleRegister, // 가입
  handleCheckUserId, // 아이디 중복 확인
  isSubmitting, // 가입 요청 중
  isChecking, // 중복 확인 중
  userIdCheckStatus, // idle | available | taken
}) => {
  return (
    <Container style = {{ maxWidth: "400px", marginTop: "50px" }}>

      {/* 제목 */}
      <h2>회원가입</h2>
      <p className="text-muted small">
        가입 시 <code>아이디@도메인</code> 메일함이 함께 생성됩니다.
      </p>

      {/* 가입 입력 */}
      <Form
        onSubmit = {(e) => {
          e.preventDefault();
          if (!isSubmitting) {
            handleRegister();
          }
        }}
      >

        {/* 아이디 */}
        <Form.Group className="mb-3 row">
          <Form.Label column sm = {3}>
            ID
          </Form.Label>
          <div className="col-sm-9">
            <InputGroup>
              <Form.Control
                type="text"
                value = {userInfo.userId}
                onChange = {(e) =>
                  setUserInfo((prev) => ({ ...prev, userId: e.target.value }))
                }
                placeholder="영문, 숫자, 밑줄 (3자 이상)"
                autoComplete="username"
              />
              <Button
                type="button"
                variant="outline-secondary"
                onClick = {handleCheckUserId}
                disabled = {isChecking || isSubmitting}
              >
                {isChecking ? "확인 중…" : "중복확인"}
              </Button>
            </InputGroup>
            {userIdCheckStatus === "available" && (
              <Form.Text className="text-success">사용 가능한 아이디입니다.</Form.Text>
            )}
            {userIdCheckStatus === "taken" && (
              <Form.Text className="text-danger">이미 사용 중인 아이디입니다.</Form.Text>
            )}
          </div>
        </Form.Group>

        {/* 비밀번호 */}
        <Form.Group className="mb-3 row">
          <Form.Label column sm = {3}>
            Password
          </Form.Label>
          <div className="col-sm-9">
            <Form.Control
              type="password"
              value = {userInfo.password}
              onChange = {(e) =>
                setUserInfo((prev) => ({ ...prev, password: e.target.value }))
              }
              placeholder="8자 이상, 영문·숫자·특수문자"
              autoComplete="new-password"
            />
          </div>
        </Form.Group>

        {/* 비밀번호 확인 */}
        <Form.Group className="mb-3 row">
          <Form.Label column sm = {3}>
            Confirm
          </Form.Label>
          <div className="col-sm-9">
            <Form.Control
              type="password"
              value = {userInfo.passwordConfirm}
              onChange = {(e) =>
                setUserInfo((prev) => ({
                  ...prev,
                  passwordConfirm: e.target.value,
                }))
              }
              placeholder="비밀번호 확인"
              autoComplete="new-password"
            />
          </div>
        </Form.Group>

        {/* 가입 */}
        <Button
          type="submit"
          variant="primary"
          className="w-100"
          disabled = {isSubmitting || isChecking}
        >
          {isSubmitting ? "가입 중…" : "회원가입"}
        </Button>
      </Form>

      {/* 로그인 안내 */}
      <p className="text-center mt-3 small">
        이미 계정이 있으신가요? <Link to="/login">로그인</Link>
      </p>
    </Container>
  );
};

export default RegisterForm;
