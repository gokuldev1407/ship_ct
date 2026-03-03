import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp, getCompletionPercentage } from '../context/AppContext';
import { STAGE_FIELDS, STAGES, type Shipment, type StageName } from '../data/mockData';
import { HiOutlinePlus, HiOutlineSearch } from 'react-icons/hi';

export default function ShipmentList() {
    const { state, dispatch } = useApp();
    const navigate = useNavigate();
    const [showModal, setShowModal] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState('');
    const [filter, setFilter] = useState('');

    const filtered = state.shipments.filter((s) => {
        const customer = state.customers.find((c) => c.id === s.customerId);
        const q = filter.toLowerCase();
        return (
            s.refNumber.toLowerCase().includes(q) ||
            customer?.name.toLowerCase().includes(q) ||
            s.docStatus.toLowerCase().includes(q)
        );
    });

    function handleCreate() {
        if (!selectedCustomer) return;
        const template = state.templates.find((t) => t.assignedCustomers.includes(selectedCustomer));
        if (!template) {
            alert('No template assigned to this customer. Please assign one in Template Studio first.');
            return;
        }
        const id = `shp-${Date.now()}`;
        const refNumber = `SHP-2026-${String(state.shipments.length + 1).padStart(3, '0')}`;

        const stages: Record<string, { completed: boolean; fields: Record<string, boolean> }> = {};
        STAGES.forEach((s: StageName) => {
            const fields: Record<string, boolean> = {};
            STAGE_FIELDS[s].forEach((f: string) => (fields[f] = false));
            stages[s] = { completed: false, fields };
        });

        const newShipment: Shipment = {
            id,
            refNumber,
            customerId: selectedCustomer,
            templateId: template.id,
            templateVersion: template.version,
            items: [{ id: 'item-1', description: 'New Item', quantity: 100, unitPrice: 10, total: 1000 }],
            blNumber: '',
            createdAt: new Date().toISOString(),
            stages,
            docStatus: 'Draft',
            docHistory: [{ status: 'Draft', timestamp: new Date().toISOString(), note: 'Invoice auto-generated' }],
            documentVersion: 1,
            customFields: [],
        };

        dispatch({ type: 'CREATE_SHIPMENT', shipment: newShipment });
        setShowModal(false);
        setSelectedCustomer('');
        navigate(`/shipments/${id}`);
    }

    return (
        <div className="shipment-list fade-in">
            <div className="shipment-list__toolbar">
                <div className="search-box">
                    <HiOutlineSearch className="search-box__icon" />
                    <input
                        className="search-box__input"
                        placeholder="Search shipments…"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    />
                </div>
                <button className="btn btn--primary" onClick={() => setShowModal(true)}>
                    <HiOutlinePlus /> New Shipment
                </button>
            </div>

            <div className="card">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Ref #</th>
                            <th>Customer</th>
                            <th>Template</th>
                            <th>Status</th>
                            <th>Completion</th>
                            <th>Created</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan={6} className="text-center text-muted">No shipments found</td>
                            </tr>
                        )}
                        {filtered.map((s) => {
                            const customer = state.customers.find((c) => c.id === s.customerId);
                            const template = state.templates.find((t) => t.id === s.templateId);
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
                                        {template?.name ?? '—'}
                                        <span className="badge badge--version">v{s.templateVersion}</span>
                                    </td>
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
            </div>

            {/* Create Shipment Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal__title">Create New Shipment</h2>
                        <div className="form-group">
                            <label className="form-label">Select Customer</label>
                            <select
                                className="form-select"
                                value={selectedCustomer}
                                onChange={(e) => setSelectedCustomer(e.target.value)}
                            >
                                <option value="">— Choose Customer —</option>
                                {state.customers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.country})
                                    </option>
                                ))}
                            </select>
                        </div>
                        {selectedCustomer && (
                            <div className="modal__info">
                                <p className="text-muted">
                                    Template:{' '}
                                    <strong>
                                        {state.templates.find((t) => t.assignedCustomers.includes(selectedCustomer))?.name ??
                                            'None assigned'}
                                    </strong>
                                </p>
                            </div>
                        )}
                        <div className="modal__actions">
                            <button className="btn btn--ghost" onClick={() => setShowModal(false)}>
                                Cancel
                            </button>
                            <button className="btn btn--primary" onClick={handleCreate} disabled={!selectedCustomer}>
                                Create Shipment
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
