import { useApp } from '../context/AppContext';
import { getCompletionPercentage } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { HiOutlineCube, HiOutlineDocumentText, HiOutlineClipboardCheck, HiOutlineTruck } from 'react-icons/hi';

export default function Dashboard() {
    const { state } = useApp();
    const navigate = useNavigate();

    const totalShipments = state.shipments.length;
    const activeShipments = state.shipments.filter((s) => s.docStatus !== 'Approved').length;
    const pendingApproval = state.shipments.filter((s) => s.docStatus === 'Submitted' || s.docStatus === 'Resubmitted').length;
    const docsGenerated = state.shipments.reduce((acc, s) => acc + s.docHistory.length, 0);

    const cards = [
        { label: 'Total Shipments', value: totalShipments, icon: <HiOutlineCube />, color: 'var(--accent-blue)' },
        { label: 'Active', value: activeShipments, icon: <HiOutlineTruck />, color: 'var(--accent-green)' },
        { label: 'Pending Approval', value: pendingApproval, icon: <HiOutlineClipboardCheck />, color: 'var(--accent-amber)' },
        { label: 'Docs Generated', value: docsGenerated, icon: <HiOutlineDocumentText />, color: 'var(--accent-purple)' },
    ];

    return (
        <div className="dashboard fade-in">
            <div className="dashboard__cards">
                {cards.map((c) => (
                    <div key={c.label} className="stat-card" style={{ '--card-accent': c.color } as React.CSSProperties}>
                        <div className="stat-card__icon">{c.icon}</div>
                        <div className="stat-card__body">
                            <span className="stat-card__value">{c.value}</span>
                            <span className="stat-card__label">{c.label}</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="dashboard__sections">
                <section className="card">
                    <h2 className="card__title">Recent Shipments</h2>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Ref #</th>
                                <th>Customer</th>
                                <th>Status</th>
                                <th>Completion</th>
                                <th>Created</th>
                            </tr>
                        </thead>
                        <tbody>
                            {state.shipments.map((s) => {
                                const customer = state.customers.find((c) => c.id === s.customerId);
                                const pct = getCompletionPercentage(s);
                                return (
                                    <tr
                                        key={s.id}
                                        className="data-table__row--clickable"
                                        onClick={() => navigate(`/shipments/${s.id}`)}
                                    >
                                        <td className="fw-medium">{s.refNumber}</td>
                                        <td>{customer?.name ?? '—'}</td>
                                        <td>
                                            <span className={`badge badge--${s.docStatus.toLowerCase()}`}>{s.docStatus}</span>
                                        </td>
                                        <td>
                                            <div className="progress-bar">
                                                <div className="progress-bar__fill" style={{ width: `${pct}%` }} />
                                            </div>
                                            <span className="progress-bar__label">{pct}%</span>
                                        </td>
                                        <td className="text-muted">{new Date(s.createdAt).toLocaleDateString()}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </section>

                <section className="card">
                    <h2 className="card__title">Stage Overview</h2>
                    <div className="stage-overview">
                        {state.shipments.map((s) => {
                            const pct = getCompletionPercentage(s);
                            return (
                                <div key={s.id} className="stage-overview__item">
                                    <span className="stage-overview__ref">{s.refNumber}</span>
                                    <div className="progress-ring" style={{ '--pct': pct } as React.CSSProperties}>
                                        <svg viewBox="0 0 36 36" className="progress-ring__svg">
                                            <path
                                                className="progress-ring__bg"
                                                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                            />
                                            <path
                                                className="progress-ring__fill"
                                                strokeDasharray={`${pct}, 100`}
                                                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                            />
                                        </svg>
                                        <span className="progress-ring__text">{pct}%</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>
        </div>
    );
}
