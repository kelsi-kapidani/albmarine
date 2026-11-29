import {Alert, Button, Card, Flex, Form, Input, Typography} from 'antd';
import { useState } from 'react';
import {Link, useLocation, useNavigate} from 'react-router';
import {portalBlue, portalError} from '../portal_components/PortalPage';
import { useLoginMutation } from '../slices/authAPI';

type LoginValues = { email: string; password: string };
type LoginLocationState = { from?: string; accountCreated?: boolean; email?: string };

export function LogIn() {
    const navigate = useNavigate();
    const location = useLocation();
    const state = location.state as LoginLocationState | null;
    const [login, { isLoading, error }] = useLoginMutation();
    const [errorMessage, setErrorMessage] = useState<string>();
    const from = typeof state?.from === 'string' ? state.from : '';
    const returnTo = /^\/portal(?:[/?#]|$)/.test(from) && !/^\/portal\/(?:login|signup)(?:[/?#]|$)/i.test(from) ? from : '/portal';

    async function handleLogIn({ email, password }: LoginValues) {
        if (isLoading) return;
        setErrorMessage(undefined);

        try {
            await login({ email: email.trim().toLowerCase(), password }).unwrap();
            navigate(returnTo, { replace: true });
        } catch (error) {
            setErrorMessage(portalError(error, 'Could not sign in. Please try again.'));
        }
    }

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
                    <div style={{marginBottom:'5px'}}>
                        Don’t have an account?{' '}
                        <Link to="/portal/signup" state={{ from }} style={{ color: portalBlue, textDecoration: 'underline', fontWeight: 600 }}>
                            Create an account
                        </Link>
                    </div>
                    <Button type="primary" htmlType="submit" style={{backgroundColor:'var(--albmarine-blue)'}} loading={isLoading} block>
                        Sign in
                    </Button>
                </Form>
            </Card>
        </Flex>
    );
}
