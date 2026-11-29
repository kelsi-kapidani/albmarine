import { Alert, Button, Card, Flex, Form, Input, Typography } from 'antd';
import { useLocation, useNavigate } from 'react-router';
import { useLoginMutation } from '../slices/authAPI';

type LoginValues = { email: string; password: string };

export function LogIn() {
  const location = useLocation();
  const navigate = useNavigate();
  const [login, { isLoading, error }] = useLoginMutation();

  const status = error && 'status' in error ? error.status : undefined;
  let errorMessage = 'Could not sign in right now. Please try again.';

  if (status === 401) errorMessage = 'Incorrect email or password.';
  if (status === 403) errorMessage = 'This account is not allowed to sign in.';
  if (status === 429) errorMessage = 'Too many sign-in attempts. Please wait and try again.';

  const handleLogIn = async ({ email, password }: LoginValues) => {
    if (isLoading) return;

    try {
      await login({ email: email.trim(), password }).unwrap();
    } catch {
      return;
    }

    const from = location.state?.from;
    navigate(typeof from === 'string' ? from : '/portal', { replace: true });
  };

  return (
      <Flex align="center" justify="center" style={{ minHeight: '60vh', padding: '24px 16px' }}>
        <Card style={{ width: '100%', maxWidth: 420 }}>
          <Typography.Title level={3} style={{ marginTop: 0, textAlign: 'center' }}>
            Sign in
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ textAlign: 'center' }}>
            Access the Albmarine educational portal.
          </Typography.Paragraph>

          {error && (
              <Alert type="error" showIcon message={errorMessage} style={{ marginBottom: 20 }} />
          )}

          <Form<LoginValues> layout="vertical" onFinish={handleLogIn} size="large" requiredMark={false}>
            <Form.Item
                label="Email"
                name="email"
                rules={[
                  { required: true, message: 'Enter your email address.' },
                  { type: 'email', message: 'Enter a valid email address.' },
                ]}
            >
              <Input type="email" autoComplete="username" />
            </Form.Item>

            <Form.Item label="Password" name="password" rules={[{ required: true, message: 'Enter your password.' }]}>
              <Input.Password autoComplete="current-password" />
            </Form.Item>

            <Button type="primary" htmlType="submit" style={{backgroundColor:'var(--albmarine-blue)'}} loading={isLoading} block>
              Sign in
            </Button>
          </Form>
        </Card>
      </Flex>
  );
}