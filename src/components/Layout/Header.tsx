import { useLocation } from 'react-router-dom';
import { HiOutlineBell, HiOutlineUser } from 'react-icons/hi';

const titles: Record<string, string> = {
    '/': 'Dashboard',
    '/shipments': 'Shipments',
    '/templates': 'Template Studio',
};

export default function Header() {
    const { pathname } = useLocation();

    const base = '/' + pathname.split('/')[1];
    const title = titles[base] || titles[pathname] || 'Shipment Workspace';

    return (
        <header className="header">
            <div className="header__left">
                <h1 className="header__title">{title}</h1>
                <span className="header__subtitle">Shipment Document Automation Control Tower</span>
            </div>
            <div className="header__right">
                <button className="header__icon-btn" title="Notifications">
                    <HiOutlineBell />
                    <span className="header__badge">3</span>
                </button>
                <div className="header__avatar" title="Admin User">
                    <HiOutlineUser />
                </div>
            </div>
        </header>
    );
}
