import { NavLink } from 'react-router-dom';
import { LayoutList, Plus, BarChart3, ListChecks, LogOut, BookOpen, Search } from 'lucide-react';

interface BottomNavProps {
    onSignOut: () => void;
    onAddClick: () => void;
}

export function BottomNav({ onSignOut, onAddClick }: BottomNavProps) {
    return (
        <nav
            className="dashboard-nav fixed bottom-0 inset-x-0 lg:static lg:order-first flex items-center justify-around lg:justify-start lg:gap-1 px-4 py-2 lg:px-3 z-20"
        >
            <NavLink
                to="/dashboard"
                end
                className="dashboard-nav-link"
            >
                <LayoutList size={16} />
                <span>Queue</span>
            </NavLink>

            <button
                onClick={onAddClick}
                className="flex flex-col items-center justify-center rounded-full -mt-6 w-14 h-14 lg:hidden"
                style={{ background: 'var(--db-accent)', color: '#0b0e14' }}
                aria-label="Add role"
            >
                <Plus size={24} />
            </button>

            <NavLink
                to="/dashboard/metrics"
                className="dashboard-nav-link"
            >
                <BarChart3 size={16} />
                <span>Metrics</span>
            </NavLink>

            <NavLink
                to="/dashboard/searches"
                className="dashboard-nav-link"
            >
                <Search size={16} />
                <span>Searches</span>
            </NavLink>

            <NavLink
                to="/dashboard/rules"
                className="dashboard-nav-link"
            >
                <ListChecks size={16} />
                <span>Rules</span>
            </NavLink>

            <NavLink
                to="/dashboard/knowledge"
                className="dashboard-nav-link"
            >
                <BookOpen size={16} />
                <span>Knowledge</span>
            </NavLink>

            <div className="hidden lg:flex items-center gap-2 ml-auto">
                <button onClick={onAddClick} className="db-btn">
                    <Plus size={16} /> Add role
                </button>
                <button onClick={onSignOut} className="db-btn db-btn--quiet db-btn--icon" aria-label="Sign out on this device" title="Sign out on this device">
                    <LogOut size={16} />
                </button>
            </div>
        </nav>
    );
}
