import { Alert, Avatar, Button, Drawer, Dropdown, Grid, Modal } from 'antd';
import type { MenuProps } from 'antd';
import { ChevronDown, ChevronLeft, House, LogIn, LogOut, Menu, UserRound } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { Link, useHref, useMatch, useNavigate } from 'react-router';
import { PortalTheme, portalBlue, portalError } from '../portal_components/PortalPage';
import { PortalShortcutLinks } from '../portal_pages/Profile';
import { useGetCurrentUserQuery, useLogoutMutation } from '../slices/authAPI';
import '../index.css';

const shippingServices = ['Shipping Agency', 'Freight Forwarder', 'Cargo Surveyor', 'ISM Ship Management', 'ISPS Code', 'Tally Services'];
const maritimeTraining = ['Skipper Training', 'STCW Training'];
const captainLinks = [
    { label: 'MarineTraffic', href: 'https://www.marinetraffic.com/en/ais/home/centerx:-12.0/centery:25.0/zoom:4' },
    { label: 'MET Office', href: 'https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/shipping-forecast' },
    { label: 'Sea Distance', href: 'https://sea-distances.org/' },
];

function ProfileLabel({ name, size = 34 }: { name: string; size?: number }) {
    return (
        <span className="albmarine-profile-label" title={name}>
            <Avatar size={size} icon={<UserRound size={size * 0.55} aria-hidden="true" />}
                style={{ background: '#d9e8f2', color: '#16476e', flexShrink: 0 }} />
            <span>{name}</span>
        </span>
    );
}

function DesktopMenu({ to, label, items, onGo }: { to: string; label: ReactNode; items: MenuProps['items']; onGo: () => void }) {
    return (
        <div className="albmarine-nav-slot">
            <Dropdown menu={{ items, selectable: false }} trigger={['hover']} overlayClassName="albmarine-nav-popup" overlayStyle={{ width: '100%' }}
                getPopupContainer={node => node.parentElement ?? document.body}>
                <Link className="albmarine-nav-link" to={to} onClick={onGo}>{label}<ChevronDown size={14} aria-hidden="true" /></Link>
            </Dropdown>
        </div>
    );
}

export function NavBar() {
    const navigate = useNavigate();
    const homeHref = useHref('/');
    const screens = Grid.useBreakpoint();
    const mobile = screens.lg === undefined ? typeof window !== 'undefined' && !window.matchMedia('(min-width: 992px)').matches : !screens.lg;
    const inPortal = useMatch('/portal/*') !== null;
    const isLoginPage = useMatch('/portal/login') !== null;
    const isSignupPage = useMatch('/portal/signup') !== null;
    const isAuthPage = isSignupPage || isLoginPage;
    const session = useGetCurrentUserQuery();
    const user = session.isError ? undefined : session.data?.user;
    const portalTarget = user ? '/portal' : '/portal/login';
    const name = user ? (user.firstName + ' ' + user.lastName).trim() || 'Your profile' : '';
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [captainDropdownOpen, setCaptainDropdownOpen] = useState(false);
    const [captainDrawerOpen, setCaptainDrawerOpen] = useState(false);
    const [confirmLogout, setConfirmLogout] = useState(false);
    const [logoutError, setLogoutError] = useState('');
    const logoutPending = useRef(false);
    const [logout, { isLoading: loggingOut }] = useLogoutMutation();

    function closeDrawer() {
        setDrawerOpen(false);
        setCaptainDrawerOpen(false);
    }

    function closeAndScroll() {
        closeDrawer();
        setCaptainDropdownOpen(false);
        window.scrollTo(0, 0);
    }

    function askToLogOut() {
        closeDrawer();
        setLogoutError('');
        setConfirmLogout(true);
    }

    async function logOut() {
        if (logoutPending.current) return;
        logoutPending.current = true;
        setLogoutError('');
        try {
            try {
                await logout().unwrap();
            } catch (error) {
                if (!(error && typeof error === 'object' && 'status' in error && error.status === 401)) throw error;
            }
            window.location.replace(homeHref);
        } catch (error) {
            setLogoutError(portalError(error, 'Could not log out. Please try again.'));
        } finally {
            logoutPending.current = false;
        }
    }

    const servicesMenu: MenuProps['items'] = shippingServices.map((label, sectionId) => ({
        key: label, label, onClick: () => { void navigate('/shipping_services', { state: { sectionId } }); },
    }));
    const trainingMenu: MenuProps['items'] = maritimeTraining.map(label => ({
        key: label, label: <Link to="/maritime_training" onClick={closeAndScroll}>{label}</Link>,
    }));
    const captainMenu: MenuProps['items'] = captainLinks.map(({ label, href }) => ({
        key: label, label: <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>,
    }));

    return (
        <PortalTheme>
            <header className="albmarine-navbar" data-portal={inPortal || undefined}>
                <div className="albmarine-brand-row">
                    <Link className="albmarine-brand-mark" to="/" aria-label="Go to home page" onClick={closeAndScroll}>
                        <img src={import.meta.env.BASE_URL + 'logo2.svg'} alt="" />
                    </Link>
                    <Link className="albmarine-brand-title" to="/" onClick={closeAndScroll}>ALBMARINE SHIPPING</Link>
                    <div className="albmarine-account">
                        {(isAuthPage || (inPortal && user)) && (
                            <Link className="albmarine-nav-action albmarine-icon-link" to="/" aria-label="Home" title="Home" onClick={closeAndScroll}>
                                <House size={21} aria-hidden="true" />
                            </Link>
                        )}
                        {user ? <>
                            {!isAuthPage && <Link to="/portal" className="albmarine-account-profile" onClick={closeAndScroll}><ProfileLabel name={name} /></Link>}
                            <Button className="albmarine-nav-action" type="text" title="Log out" aria-label="Log out"
                                icon={<LogOut size={21} aria-hidden="true" />} onClick={askToLogOut} />
                        </> : !isAuthPage && (
                            <Link className="albmarine-nav-action albmarine-icon-link" to="/portal/login" title="Log in" aria-label="Log in"
                                onClick={closeAndScroll}><UserRound size={23} aria-hidden="true" /></Link>
                        )}
                    </div>
                    <Button className="albmarine-nav-action albmarine-menu-toggle" type="text" aria-label="Open navigation menu"
                        aria-expanded={drawerOpen} icon={<Menu size={24} />} onClick={() => setDrawerOpen(true)} />
                </div>
                {inPortal ? <div className="albmarine-portal-subtitle">Educational Portal</div> : (
                    <nav className="albmarine-public-nav" aria-label="Main navigation">
                        <Link className="albmarine-nav-link" to="/" onClick={closeAndScroll}>Home</Link>
                        <DesktopMenu to="/shipping_services" label="Shipping Services" items={servicesMenu} onGo={closeAndScroll} />
                        <DesktopMenu to="/maritime_training" label="Maritime Training" items={trainingMenu} onGo={closeAndScroll} />
                        <Link className="albmarine-nav-link" to={portalTarget} onClick={closeAndScroll}>Educational Portal</Link>
                        <div className="albmarine-nav-slot">
                            <Dropdown menu={{ items: captainMenu, selectable: false }} trigger={['hover', 'click']}
                                open={captainDropdownOpen} onOpenChange={setCaptainDropdownOpen} overlayClassName="albmarine-nav-popup"
                                overlayStyle={{ width: '100%' }} getPopupContainer={node => node.parentElement ?? document.body}>
                                <button type="button" className="albmarine-nav-link" aria-haspopup="menu" aria-expanded={captainDropdownOpen}
                                    onClick={() => setCaptainDropdownOpen(true)}
                                    onKeyDown={event => { if (event.key === 'Escape') setCaptainDropdownOpen(false); }}>Captain's Area</button>
                            </Dropdown>
                        </div>
                        <Link className="albmarine-nav-link" to="/about" onClick={closeAndScroll}>About Us</Link>
                        <Link className="albmarine-nav-link" to="/contact" onClick={closeAndScroll}>Contact</Link>
                    </nav>
                )}
            </header>

            <Drawer rootClassName="portal-nav-drawer" title={<span style={{ color: '#fff' }}>{inPortal ? 'Educational Portal' : 'Albmarine'}</span>}
                closeIcon={<ChevronLeft size={30} strokeWidth={2.25} aria-hidden="true" />} placement="right" width="min(340px, 92vw)" open={mobile && drawerOpen}
                onClose={closeDrawer} styles={{
                    header: { background: portalBlue, borderColor: 'rgb(255 255 255 / 25%)' },
                    body: { background: portalBlue, color: '#fff', padding: 14, display: 'flex', flexDirection: 'column' },
                }}>
                {user && <div className="albmarine-drawer-account">
                    <Link to="/portal" className="albmarine-drawer-profile" onClick={closeAndScroll}><ProfileLabel name={name} size={44} /></Link>
                </div>}
                <nav aria-label={inPortal ? 'Portal navigation' : 'Main navigation'} className="albmarine-drawer-links">
                    <Link to="/" onClick={closeAndScroll}>Home</Link>
                    {inPortal ? (
                        <>
                            {user && <Link to="/portal" onClick={closeAndScroll}>Your Profile</Link>}
                            <PortalShortcutLinks role={user?.role} menu onNavigate={closeAndScroll} />
                        </>
                    ) : (
                        <>
                            <Link to="/shipping_services" onClick={closeAndScroll}>Shipping Services</Link>
                            <Link to="/maritime_training" onClick={closeAndScroll}>Maritime Training</Link>
                            <Link to={portalTarget} onClick={closeAndScroll}>Educational Portal</Link>
                            <button type="button" className="albmarine-drawer-disclosure" aria-expanded={captainDrawerOpen}
                                aria-controls="albmarine-captain-drawer-links"
                                onClick={() => setCaptainDrawerOpen(open => !open)}>Captain's Area</button>
                            <div className="albmarine-drawer-sublinks" id="albmarine-captain-drawer-links" hidden={!captainDrawerOpen}>
                                {captainLinks.map(({ label, href }) => (
                                    <a key={href} href={href} target="_blank" rel="noopener noreferrer" onClick={closeDrawer}>{label}</a>
                                ))}
                            </div>
                            <Link to="/about" onClick={closeAndScroll}>About Us</Link>
                            <Link to="/contact" onClick={closeAndScroll}>Contact</Link>
                        </>
                    )}
                </nav>
                {user ? (
                    <Button className="albmarine-nav-action albmarine-drawer-auth" type="text"
                        icon={<LogOut size={18} aria-hidden="true" />} onClick={askToLogOut}>Log out</Button>
                ) : (
                    <Link className="albmarine-nav-action albmarine-drawer-auth" to="/portal/login" onClick={closeAndScroll}>
                        <LogIn size={18} aria-hidden="true" />Log in
                    </Link>
                )}
            </Drawer>

            <Modal className="portal-dialog portal-confirmation" centered open={confirmLogout} title="Log out?" okText="Log out"
                confirmLoading={loggingOut} maskClosable={false} closable={!loggingOut} keyboard={!loggingOut}
                cancelButtonProps={{ disabled: loggingOut }} onOk={() => void logOut()}
                onCancel={() => { if (!logoutPending.current) setConfirmLogout(false); }}>
                <p>You’ll be signed out of the Educational Portal and returned to the home page.</p>
                {!!logoutError && <Alert showIcon type="error" message={logoutError} />}
            </Modal>
        </PortalTheme>
    );
}
