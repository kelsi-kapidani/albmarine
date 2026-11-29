import {Button, Card, Flex, Row, Spin, Typography} from 'antd'
import {Navigate, Outlet, useMatch} from 'react-router'
import { NavBar } from './main_components/NavBar';
import { FootNote } from './main_components/FootNote';
import { Home } from './pages/Home';
import {useGetCurrentUserQuery} from "./slices/authAPI.ts";


function App() {

  const session = useGetCurrentUserQuery(undefined, { refetchOnFocus: true });
  const error = session.error;
  const signedOut = !!error && 'status' in error && error.status === 401;

  const isPortal = useMatch('/portal/*') !== null;
  const isLogin = useMatch('/portal/login') !== null;
  const isSignUp = useMatch('/portal/signup') !== null;
  const isPortalAuth = isLogin || isSignUp;
  const requiresLogin = isPortal && !isPortalAuth;

    let content = location.pathname === '/' ? <Home /> : <Outlet />;

    if (requiresLogin && (signedOut || !session.data?.user)) {
        if (session.isFetching) {
            content = (
                <Flex vertical align="center" gap={12} role="status">
                    <Spin size="large" />
                    <Typography.Text>Verifying your session…</Typography.Text>
                </Flex>
            );
        } else if (signedOut) {
            const from = location.pathname + location.search + location.hash;
            content = <Navigate to="/portal/login" replace state={{ from }} />;
        } else {
            content = (
                <Card style={{ width: '100%', maxWidth: 380, textAlign: 'center', borderColor: '#ffccc7' }}>
                    <div role="alert">
                        <Typography.Title level={4} type="danger" style={{ marginTop: 0 }}>
                            Couldn’t verify your session
                        </Typography.Title>
                        <Typography.Paragraph type="secondary">
                            We couldn’t check your sign-in right now. Please try again.
                        </Typography.Paragraph>
                    </div>
                    <Button type="primary" onClick={() => void session.refetch()}>
                        Try again
                    </Button>
                </Card>
            );
        }

        content = (
            <Flex align="center" justify="center" style={{ minHeight: '50vh', padding: 24 }}>
                {content}
            </Flex>
        );
    }

    return (
        <Row gutter={[0, 40]} style={{ flexDirection: 'column', minHeight: '100vh', width: '100%', backgroundColor: '#fff' }}>
            <NavBar />
            <div style={{ flex: 1, paddingTop: 69 }}>{content}</div>
            <FootNote />
        </Row>
    );
}

export default App
