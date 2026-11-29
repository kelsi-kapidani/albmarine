import {Alert, Button, Card, Col, Flex, Form, Input, Row, Typography} from 'antd';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { portalError } from '../portal_components/PortalPage';
import { useRegisterMutation } from '../slices/authAPI';
import {NewUser} from "../slices/userAPI.ts";

type SignUpValues = {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    password: string;
    confirmPassword: string;
};

export function SignUp() {
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from;
    const [register, { isLoading, error }] = useRegisterMutation();
    const [errorMessage, setErrorMessage] = useState<string>();

    async function handleSignUp(values: SignUpValues) {
        if (isLoading) return;
        setErrorMessage(undefined);
        const email = values.email.trim().toLowerCase();
        const phoneNumber = values.phoneNumber?.trim();

        try {
            const newUser: NewUser = {
                firstName: values.firstName.trim(),
                lastName: values.lastName.trim(),
                email,
                phoneNumber: phoneNumber || null,
                password: values.password,
            };
            const { id } = await register(newUser).unwrap();
            navigate('/portal/login', {
                replace: true,
                state: { from, email, accountCreated: true, userId: id },
            });
        } catch (error) {
            setErrorMessage(portalError(error, 'Could not create your account. Please try again.'));
        }
    }

    return (
        <Flex align="center" justify="center" style={{ minHeight: '60vh', padding: '24px 16px' }}>
            <Card style={{ width: '100%', maxWidth: 420 }}>
                <Typography.Title level={3} style={{ marginTop: 0, textAlign: 'center' }}>
                    Sign Up
                </Typography.Title>
                <Typography.Paragraph type="secondary" style={{ textAlign: 'center' }}>
                    Create a new account to access the portal.
                </Typography.Paragraph>

                {error && (
                    <Alert type="error" showIcon message={errorMessage} style={{ marginBottom: 20 }} />
                )}

                <Form<SignUpValues> name="portal-signup" layout="vertical" requiredMark={false} disabled={isLoading} onFinish={handleSignUp}>
                    <Row gutter={12}>
                        <Col xs={24} sm={12}>
                            <Form.Item name="firstName" label="First name"
                                       rules={[{ required: true, whitespace: true, message: 'Enter your first name.' }]}>
                                <Input autoComplete="given-name" maxLength={100} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="lastName" label="Last name"
                                       rules={[{ required: true, whitespace: true, message: 'Enter your last name.' }]}>
                                <Input autoComplete="family-name" maxLength={100} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item name="email" label="Email" rules={[
                        { required: true, message: 'Enter your email address.' },
                        { type: 'email', transform: value => typeof value === 'string' ? value.trim() : value, message: 'Enter a valid email address.' },
                    ]}>
                        <Input type="email" autoComplete="email" maxLength={255} />
                    </Form.Item>
                    <Form.Item name="phoneNumber" label="Phone number (optional)" rules={[{
                        validator: (_, value?: string) => value?.trim() && value.trim().length < 5
                            ? Promise.reject(new Error('Enter at least 5 characters or leave the phone number blank.'))
                            : Promise.resolve(),
                    }]}>
                        <Input type="tel" autoComplete="tel" maxLength={20} />
                    </Form.Item>
                    <Form.Item name="password" label="Password" validateFirst
                               extra="At least 8 characters, with an uppercase letter, a number, and a special character."
                               rules={[
                                   { required: true, message: 'Create a password.' },
                                   { min: 8, max: 128, message: 'Use between 8 and 128 characters.' },
                                   { pattern: /\p{Lu}/u, message: 'Include an uppercase letter.' },
                                   { pattern: /\p{N}/u, message: 'Include a number.' },
                                   { pattern: /[^\p{L}\p{N}\s]/u, message: 'Include a special character.' },
                               ]}>
                        <Input.Password autoComplete="new-password" maxLength={128} />
                    </Form.Item>
                    <Form.Item name="confirmPassword" label="Confirm password" dependencies={['password']} validateFirst rules={[
                        { required: true, message: 'Confirm your password.' },
                        ({ getFieldValue }) => ({
                            validator: (_, value?: string) => value === getFieldValue('password')
                                ? Promise.resolve()
                                : Promise.reject(new Error('The passwords do not match.')),
                        }),
                    ]}>
                        <Input.Password autoComplete="new-password" maxLength={128} />
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button
                            type="primary"
                            htmlType="submit"
                            size="large"
                            style={{ backgroundColor: 'var(--albmarine-blue)' }}
                            loading={isLoading}
                            block
                        >
                            Create account
                        </Button>
                    </Form.Item>
                </Form>
            </Card>
        </Flex>
    );
}
