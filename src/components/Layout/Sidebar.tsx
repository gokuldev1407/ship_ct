import { NavLink } from 'react-router-dom';
import {
    HiOutlineViewGrid,
    HiOutlineCube,
    HiOutlineTemplate,
    HiOutlineCollection,
} from 'react-icons/hi';
import { useState } from 'react';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';

export default function Sidebar() {
    const [collapsed, setCollapsed] = useState(false);

    const links = [
        { to: '/', icon: <HiOutlineViewGrid />, label: 'Dashboard' },
        { to: '/shipments', icon: <HiOutlineCube />, label: 'Shipments' },
        { to: '/templates', icon: <HiOutlineTemplate />, label: 'Template Studio' },
        { to: '/template-library', icon: <HiOutlineCollection />, label: 'Template Library' },
    ];

    return (
        <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
            <div className="sidebar__brand">
                {!collapsed && (
                    <>
                        <span className="sidebar__logo">⚓</span>
                        <span className="sidebar__title">Ship-CT</span>
                    </>
                )}
                {collapsed && <span className="sidebar__logo">⚓</span>}
            </div>

            <nav className="sidebar__nav">
                {links.map((l) => (
                    <NavLink
                        key={l.to}
                        to={l.to}
                        end={l.to === '/'}
                        className={({ isActive }) =>
                            `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
                        }
                    >
                        <span className="sidebar__icon">{l.icon}</span>
                        {!collapsed && <span className="sidebar__label">{l.label}</span>}
                    </NavLink>
                ))}
            </nav>

            <button
                className="sidebar__toggle"
                onClick={() => setCollapsed((c) => !c)}
                title={collapsed ? 'Expand' : 'Collapse'}
            >
                {collapsed ? <HiOutlineChevronRight /> : <HiOutlineChevronLeft />}
            </button>
        </aside>
    );
}
