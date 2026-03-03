import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp, getCompletionPercentage, getMissingFields, canFinalApprove } from '../context/AppContext';
import { STAGES, DOC_STATUSES, initialTemplates, type Block, type CustomField, type BlockField, type Template } from '../data/mockData';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import {
    HiOutlineArrowLeft,
    HiOutlineCheckCircle,
    HiOutlineExclamation,
    HiOutlineExclamationCircle,
    HiOutlineDocumentText,
    HiOutlineEye,
    HiOutlineEyeOff,
    HiOutlineTrash,
    HiOutlinePlus,
    HiOutlineSave,
    HiOutlineMenu,
    HiOutlineTemplate,
    HiOutlinePencil,
} from 'react-icons/hi';

type Tab = 'details' | 'preview' | 'stages' | 'lifecycle' | 'template';

export default function ShipmentWorkspace() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { state, dispatch } = useApp();
    const [tab, setTab] = useState<Tab>('details');
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [approvalResult, setApprovalResult] = useState<{ ok: boolean; reasons: string[] } | null>(null);

    const shipment = state.shipments.find((s) => s.id === id);
    if (!shipment) return <div className="card text-center">Shipment not found.</div>;

    const customer = state.customers.find((c) => c.id === shipment.customerId);
    const template = state.templates.find((t) => t.id === shipment.templateId);
    const pct = getCompletionPercentage(shipment);
    const grandTotal = shipment.items.reduce((a, i) => a + i.total, 0);

    /* ── Item editing ── */
    function updateItem(itemId: string, field: 'quantity' | 'unitPrice' | 'description', value: string) {
        const items = shipment!.items.map((item) => {
            if (item.id !== itemId) return item;
            if (field === 'description') return { ...item, description: value };
            const numVal = parseFloat(value) || 0;
            const updated = { ...item, [field]: numVal };
            updated.total = updated.quantity * updated.unitPrice;
            return updated;
        });
        dispatch({ type: 'UPDATE_SHIPMENT', shipment: { ...shipment!, items, documentVersion: shipment!.documentVersion + 1 } });
    }

    function updateBL(value: string) {
        dispatch({ type: 'UPDATE_SHIPMENT', shipment: { ...shipment!, blNumber: value } });
        if (value.trim()) {
            dispatch({ type: 'TOGGLE_STAGE_FIELD', shipmentId: shipment!.id, stage: 'Logistics', field: 'BL Number' });
        }
    }

    /* ── Final Approval ── */
    function handleFinalApprove() {
        const result = canFinalApprove(shipment!);
        setApprovalResult(result);
        if (!result.ok) {
            setShowApprovalModal(true);
        } else {
            dispatch({ type: 'UPDATE_DOC_STATUS', shipmentId: shipment!.id, status: 'Approved', note: 'Final approval granted' });
        }
    }

    /* ── Doc status ── */
    function advanceDocStatus() {
        const idx = DOC_STATUSES.indexOf(shipment!.docStatus as typeof DOC_STATUSES[number]);
        if (idx < DOC_STATUSES.length - 1) {
            dispatch({ type: 'UPDATE_DOC_STATUS', shipmentId: shipment!.id, status: DOC_STATUSES[idx + 1] });
        }
    }

    const tabs: { key: Tab; label: string }[] = [
        { key: 'details', label: 'Details' },
        { key: 'preview', label: 'Document Preview' },
        { key: 'stages', label: 'Stages' },
        { key: 'lifecycle', label: 'Doc Lifecycle' },
        { key: 'template', label: 'Template Editor' },
    ];

    return (
        <div className="workspace fade-in">
            {/* Header */}
            <div className="workspace__header">
                <button className="btn btn--ghost" onClick={() => navigate('/shipments')}>
                    <HiOutlineArrowLeft /> Back
                </button>
                <div className="workspace__info">
                    <h2>{shipment.refNumber}</h2>
                    <span className="text-muted">{customer?.name}</span>
                </div>
                <div className="workspace__meta">
                    <span className={`badge badge--${shipment.docStatus.toLowerCase()}`}>{shipment.docStatus}</span>
                    <div className="progress-bar progress-bar--lg">
                        <div className="progress-bar__fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="fw-medium">{pct}% Complete</span>
                </div>
                <button className="btn btn--success" onClick={handleFinalApprove}>
                    <HiOutlineCheckCircle /> Final Approve
                </button>
            </div>

            {/* Tabs */}
            <div className="workspace__tabs">
                {tabs.map((t) => (
                    <button
                        key={t.key}
                        className={`workspace__tab ${tab === t.key ? 'workspace__tab--active' : ''}`}
                        onClick={() => setTab(t.key)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="workspace__content">
                {tab === 'details' && (
                    <DetailsTab
                        shipment={shipment}
                        customer={customer}
                        template={template}
                        grandTotal={grandTotal}
                        updateItem={updateItem}
                        updateBL={updateBL}
                    />
                )}
                {tab === 'preview' && <PreviewTab shipment={shipment} template={template} customer={customer} grandTotal={grandTotal} />}
                {tab === 'stages' && <StagesTab shipment={shipment} dispatch={dispatch} />}
                {tab === 'lifecycle' && <LifecycleTab shipment={shipment} advanceDocStatus={advanceDocStatus} />}
                {tab === 'template' && <TemplateEditorTab shipment={shipment} template={template} dispatch={dispatch} />}
            </div>

            {/* Approval Blocked Modal */}
            {showApprovalModal && approvalResult && (
                <div className="modal-overlay" onClick={() => setShowApprovalModal(false)}>
                    <div className="modal modal--warning" onClick={(e) => e.stopPropagation()}>
                        <div className="modal__icon-header">
                            <HiOutlineExclamationCircle className="modal__warn-icon" />
                            <h2 className="modal__title">Approval Blocked</h2>
                        </div>
                        <p className="text-muted">The following issues must be resolved before final approval:</p>
                        <ul className="modal__issues">
                            {approvalResult.reasons.map((r, i) => (
                                <li key={i}>
                                    <HiOutlineExclamation /> {r}
                                </li>
                            ))}
                        </ul>
                        <div className="modal__actions">
                            <button className="btn btn--primary" onClick={() => setShowApprovalModal(false)}>
                                Understood
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ═══════════════════ Sub-Components ═══════════════════ */

function DetailsTab({
    shipment, customer, template, grandTotal, updateItem, updateBL,
}: {
    shipment: any; customer: any; template: any; grandTotal: number;
    updateItem: (id: string, field: any, val: string) => void;
    updateBL: (v: string) => void;
}) {
    return (
        <div className="details-grid">
            <div className="card">
                <h3 className="card__title">Shipment Information</h3>
                <div className="info-grid">
                    <div><label className="form-label">Customer</label><p>{customer?.name ?? '—'}</p></div>
                    <div><label className="form-label">Country</label><p>{customer?.country ?? '—'}</p></div>
                    <div>
                        <label className="form-label">Template</label>
                        <p>{template?.name ?? '—'} <span className="badge badge--version">v{shipment.templateVersion}</span></p>
                    </div>
                    <div>
                        <label className="form-label">BL Number</label>
                        <input
                            className="form-input"
                            value={shipment.blNumber}
                            placeholder="Enter BL Number"
                            onChange={(e) => updateBL(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="card">
                <h3 className="card__title">
                    Line Items
                    <span className="badge badge--version">Doc v{shipment.documentVersion}</span>
                </h3>
                <table className="data-table">
                    <thead>
                        <tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
                    </thead>
                    <tbody>
                        {shipment.items.map((item: any) => (
                            <tr key={item.id}>
                                <td>
                                    <input className="form-input form-input--table" value={item.description}
                                        onChange={(e) => updateItem(item.id, 'description', e.target.value)} />
                                </td>
                                <td>
                                    <input className="form-input form-input--table form-input--number" type="number"
                                        value={item.quantity} onChange={(e) => updateItem(item.id, 'quantity', e.target.value)} />
                                </td>
                                <td>
                                    <input className="form-input form-input--table form-input--number" type="number"
                                        value={item.unitPrice} step="0.01"
                                        onChange={(e) => updateItem(item.id, 'unitPrice', e.target.value)} />
                                </td>
                                <td className="fw-medium">${item.total.toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colSpan={3} className="text-right fw-medium">Grand Total</td>
                            <td className="fw-medium">${grandTotal.toLocaleString()}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}

function PreviewTab({ shipment, template, customer, grandTotal }: { shipment: any; template: any; customer: any; grandTotal: number }) {
    const currentTemplate = template;
    const visibleBlocks = currentTemplate?.blocks.filter((b: any) => b.visible) ?? [];

    return (
        <div className="preview-container">
            <div className="preview-header-badges">
                <span className="badge badge--version">Template v{shipment.templateVersion}</span>
                <span className="badge badge--version">Document v{shipment.documentVersion}</span>
            </div>
            <div className="doc-preview">
                {visibleBlocks.map((block: any) => (
                    <div key={block.id} className="doc-preview__block slide-in">
                        {block.id === 'header' && (
                            <div className="doc-block doc-block--header">
                                <h2>COMMERCIAL INVOICE</h2>
                                <p>Ref: {shipment.refNumber}</p>
                                <p>Date: {new Date(shipment.createdAt).toLocaleDateString()}</p>
                            </div>
                        )}
                        {block.id === 'buyer' && (
                            <div className="doc-block">
                                <h4>Buyer Information</h4>
                                <p><strong>{customer?.name}</strong></p>
                                <p>{customer?.country}</p>
                                <p>{customer?.email}</p>
                            </div>
                        )}
                        {block.id === 'items' && (
                            <div className="doc-block">
                                <h4>Item Details</h4>
                                <table className="doc-table">
                                    <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
                                    <tbody>
                                        {shipment.items.map((item: any) => (
                                            <tr key={item.id}>
                                                <td>{item.description}</td>
                                                <td>{item.quantity}</td>
                                                <td>${item.unitPrice}</td>
                                                <td>${item.total.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot><tr><td colSpan={3}><strong>Total</strong></td><td><strong>${grandTotal.toLocaleString()}</strong></td></tr></tfoot>
                                </table>
                            </div>
                        )}
                        {block.id === 'bank' && (
                            <div className="doc-block">
                                <h4>Bank Details</h4>
                                <p>Bank: International Trade Bank</p>
                                <p>Account: 1234-5678-9012</p>
                                <p>SWIFT: ITBKUS33</p>
                            </div>
                        )}
                        {block.id === 'declaration' && (
                            <div className="doc-block">
                                <h4>Declaration</h4>
                                <p>We hereby declare that the goods described above are of domestic origin and manufacture.</p>
                            </div>
                        )}
                        {block.type === 'custom' && (
                            <div className="doc-block">
                                <h4>{block.label}</h4>
                                <p>{block.content || 'Custom block content'}</p>
                            </div>
                        )}
                    </div>
                ))}
                {/* Custom Fields Section */}
                {shipment.customFields && shipment.customFields.length > 0 && (
                    <div className="doc-preview__block slide-in">
                        <div className="doc-block">
                            <h4>Additional Information</h4>
                            <table className="doc-table">
                                <tbody>
                                    {shipment.customFields.map((field: any) => (
                                        <tr key={field.id}>
                                            <td><strong>{field.label}</strong></td>
                                            <td>{field.value || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
                {visibleBlocks.length === 0 && (!shipment.customFields || shipment.customFields.length === 0) && (
                    <p className="text-center text-muted">No visible blocks or custom fields in this template.</p>
                )}
            </div>
        </div>
    );
}

function StagesTab({ shipment, dispatch }: { shipment: any; dispatch: any }) {
    const [activeStage, setActiveStage] = useState<string>(STAGES[0]);
    const missing = getMissingFields(shipment, activeStage);

    return (
        <div className="stages-container">
            {/* Pipeline */}
            <div className="pipeline">
                {STAGES.map((stage, i) => {
                    const s = shipment.stages[stage];
                    const status = s?.completed ? 'complete' : Object.values(s?.fields ?? {}).some(Boolean) ? 'partial' : 'pending';
                    return (
                        <button
                            key={stage}
                            className={`pipeline__stage pipeline__stage--${status} ${activeStage === stage ? 'pipeline__stage--active' : ''}`}
                            onClick={() => setActiveStage(stage)}
                        >
                            <span className="pipeline__number">{i + 1}</span>
                            <span className="pipeline__name">{stage}</span>
                        </button>
                    );
                })}
            </div>

            {/* Active Stage Details */}
            <div className="card stage-detail">
                <h3 className="card__title">{activeStage}</h3>
                {missing.length > 0 && (
                    <div className="warning-panel slide-in">
                        <HiOutlineExclamation className="warning-panel__icon" />
                        <div>
                            <strong>Incomplete Fields</strong>
                            <ul>
                                {missing.map((m) => (
                                    <li key={m}>{m}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}
                <div className="stage-fields">
                    {Object.entries(shipment.stages[activeStage]?.fields ?? {}).map(([field, checked]: [string, any]) => (
                        <label key={field} className="stage-field">
                            <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                    dispatch({ type: 'TOGGLE_STAGE_FIELD', shipmentId: shipment.id, stage: activeStage, field })
                                }
                            />
                            <span className={checked ? 'stage-field__label--done' : ''}>{field}</span>
                        </label>
                    ))}
                </div>
            </div>
        </div>
    );
}

function LifecycleTab({ shipment, advanceDocStatus }: { shipment: any; advanceDocStatus: () => void }) {
    const currentIdx = DOC_STATUSES.indexOf(shipment.docStatus);
    const canAdvance = currentIdx < DOC_STATUSES.length - 1;

    return (
        <div className="lifecycle-container">
            <div className="card">
                <h3 className="card__title">
                    <HiOutlineDocumentText /> Document Status
                </h3>

                {/* Status badges row */}
                <div className="lifecycle__statuses">
                    {DOC_STATUSES.map((s, i) => (
                        <div key={s} className={`lifecycle__status ${i <= currentIdx ? 'lifecycle__status--active' : ''} ${s === shipment.docStatus ? 'lifecycle__status--current' : ''}`}>
                            {s}
                        </div>
                    ))}
                </div>

                {canAdvance && (
                    <button className="btn btn--primary" onClick={advanceDocStatus} style={{ marginTop: '1rem' }}>
                        Advance to "{DOC_STATUSES[currentIdx + 1]}"
                    </button>
                )}
            </div>

            <div className="card">
                <h3 className="card__title">Status Timeline</h3>
                <div className="timeline">
                    {shipment.docHistory.map((entry: any, i: number) => (
                        <div key={i} className="timeline__item slide-in" style={{ animationDelay: `${i * 80}ms` }}>
                            <div className="timeline__dot" />
                            <div className="timeline__content">
                                <span className={`badge badge--${entry.status.toLowerCase()}`}>{entry.status}</span>
                                <span className="timeline__time">{new Date(entry.timestamp).toLocaleString()}</span>
                                {entry.note && <p className="timeline__note">{entry.note}</p>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* ═════════════════ Template Editor Tab ═════════════════ */

function TemplateEditorTab({ shipment, template, dispatch }: { shipment: any; template: any; dispatch: any }) {
    const [viewMode, setViewMode] = useState<'custom' | 'default'>('custom');
    const [newBlockLabel, setNewBlockLabel] = useState('');
    const [newBlockContent, setNewBlockContent] = useState('');
    const [showToast, setShowToast] = useState(false);

    /* Custom field form */
    const [newFieldLabel, setNewFieldLabel] = useState('');
    const [newFieldType, setNewFieldType] = useState<CustomField['type']>('text');
    const [newFieldValue, setNewFieldValue] = useState('');

    if (!template) return <p className="text-muted">No template assigned.</p>;

    const defaultTemplate = initialTemplates.find((t) => t.id === template.id);
    const displayBlocks = viewMode === 'default' ? (defaultTemplate?.blocks ?? []) : template.blocks;

    function handleDragEnd(result: DropResult) {
        if (!result.destination) return;
        const blocks = Array.from(template.blocks);
        const [moved] = blocks.splice(result.source.index, 1);
        blocks.splice(result.destination.index, 0, moved);
        dispatch({ type: 'REORDER_BLOCKS', templateId: template.id, blocks });
    }

    function addBlock() {
        if (!newBlockLabel.trim()) return;
        const block: Block = {
            id: `custom-${Date.now()}`,
            label: newBlockLabel.trim(),
            visible: true,
            type: 'custom',
            content: newBlockContent.trim() || undefined,
        };
        dispatch({ type: 'ADD_TEMPLATE_BLOCK', templateId: template.id, block });
        setNewBlockLabel('');
        setNewBlockContent('');
    }

    function addCustomField() {
        if (!newFieldLabel.trim()) return;
        const field: CustomField = {
            id: `cf-${Date.now()}`,
            label: newFieldLabel.trim(),
            value: newFieldValue,
            type: newFieldType,
        };
        dispatch({ type: 'ADD_CUSTOM_FIELD', shipmentId: shipment.id, field });
        setNewFieldLabel('');
        setNewFieldValue('');
        setNewFieldType('text');
    }

    /* Block fields */
    const [expandedBlock, setExpandedBlock] = useState<string | null>(null);
    const [addingFieldBlock, setAddingFieldBlock] = useState<string | null>(null);
    const [blockFieldLabel, setBlockFieldLabel] = useState('');
    const [blockFieldType, setBlockFieldType] = useState<BlockField['type']>('text');
    const [saveAsToast, setSaveAsToast] = useState(false);

    function addFieldToBlock(blockId: string) {
        if (!blockFieldLabel.trim()) return;
        const field: BlockField = {
            id: `bf-${Date.now()}`,
            label: blockFieldLabel.trim(),
            value: '',
            type: blockFieldType,
        };
        dispatch({ type: 'ADD_BLOCK_FIELD', templateId: template.id, blockId, field });
        setBlockFieldLabel('');
        setBlockFieldType('text');
        setAddingFieldBlock(null);
    }

    function saveAsNewTemplate() {
        const newTmpl: Template = {
            id: `tmpl-${Date.now()}`,
            name: `${template.name} — ${shipment.refNumber}`,
            version: 1,
            assignedCustomers: [],
            blocks: JSON.parse(JSON.stringify(template.blocks)),
            isCustom: true,
            createdAt: new Date().toISOString(),
        };
        dispatch({ type: 'SAVE_SHIPMENT_AS_TEMPLATE', template: newTmpl });
        setSaveAsToast(true);
        setTimeout(() => setSaveAsToast(false), 3000);
    }

    function saveVersion() {
        dispatch({ type: 'SAVE_TEMPLATE_VERSION', templateId: template.id });
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
    }

    return (
        <div className="tmpl-editor fade-in">
            {/* Toolbar */}
            <div className="tmpl-editor__toolbar">
                <div className="tmpl-editor__toggle">
                    <button
                        className={`tmpl-editor__toggle-btn ${viewMode === 'custom' ? 'tmpl-editor__toggle-btn--active' : ''}`}
                        onClick={() => setViewMode('custom')}
                    >
                        <HiOutlinePencil /> Custom (Edited)
                    </button>
                    <button
                        className={`tmpl-editor__toggle-btn ${viewMode === 'default' ? 'tmpl-editor__toggle-btn--active' : ''}`}
                        onClick={() => setViewMode('default')}
                    >
                        <HiOutlineTemplate /> Default Template
                    </button>
                </div>
                <div className="tmpl-editor__actions">
                    <span className="badge badge--version">v{template.version}</span>
                    <button className="btn btn--secondary" onClick={saveAsNewTemplate}>
                        Save as Template
                    </button>
                    <button className="btn btn--primary" onClick={saveVersion}>
                        <HiOutlineSave /> Save as v{template.version + 1}
                    </button>
                </div>
            </div>

            {showToast && (
                <div className="toast toast--success slide-in">
                    ✓ Template saved as v{template.version}
                </div>
            )}
            {saveAsToast && (
                <div className="toast toast--success slide-in">
                    ✓ Saved as new template in Template Library!
                </div>
            )}

            <div className="tmpl-editor__grid">
                {/* ── Left: Block Editor + Custom Fields ── */}
                <div className="tmpl-editor__left">
                    {/* Block List */}
                    <div className="card">
                        <h3 className="card__title">
                            <HiOutlineTemplate /> Document Blocks
                            <span className="badge badge--version">{displayBlocks.length} blocks</span>
                        </h3>

                        {viewMode === 'custom' ? (
                            <DragDropContext onDragEnd={handleDragEnd}>
                                <Droppable droppableId="tmpl-blocks">
                                    {(provided) => (
                                        <div className="block-list" ref={provided.innerRef} {...provided.droppableProps}>
                                            {template.blocks.map((block: Block, index: number) => (
                                                <Draggable key={block.id} draggableId={block.id} index={index}>
                                                    {(prov, snap) => (
                                                        <>
                                                            <div
                                                                className={`block-item ${snap.isDragging ? 'block-item--dragging' : ''}`}
                                                                ref={prov.innerRef}
                                                                {...prov.draggableProps}
                                                            >
                                                                <span {...prov.dragHandleProps} className="block-item__handle">
                                                                    <HiOutlineMenu />
                                                                </span>
                                                                <span className={`block-item__label ${!block.visible ? 'block-item__label--hidden' : ''}`}>
                                                                    {block.label}
                                                                    {block.type === 'custom' && <span className="badge badge--custom">Custom</span>}
                                                                </span>
                                                                <div className="block-item__actions">
                                                                    <button
                                                                        className="btn btn--icon"
                                                                        title="Fields"
                                                                        onClick={() => setExpandedBlock(expandedBlock === block.id ? null : block.id)}
                                                                    >
                                                                        {(block.fields?.length ?? 0) > 0 && <span className="badge badge--version" style={{ marginRight: 4 }}>{block.fields!.length}</span>}
                                                                        {expandedBlock === block.id ? '▲' : '▼'}
                                                                    </button>
                                                                    <button
                                                                        className="btn btn--icon"
                                                                        title={block.visible ? 'Hide' : 'Show'}
                                                                        onClick={() => dispatch({ type: 'TOGGLE_BLOCK_VISIBILITY', templateId: template.id, blockId: block.id })}
                                                                    >
                                                                        {block.visible ? <HiOutlineEye /> : <HiOutlineEyeOff />}
                                                                    </button>
                                                                    <button
                                                                        className="btn btn--icon btn--danger"
                                                                        title="Remove block"
                                                                        onClick={() => dispatch({ type: 'REMOVE_TEMPLATE_BLOCK', templateId: template.id, blockId: block.id })}
                                                                    >
                                                                        <HiOutlineTrash />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                            {/* Block Fields Expansion */}
                                                            {expandedBlock === block.id && (
                                                                <div className="block-fields-panel slide-in">
                                                                    {(block.fields ?? []).length === 0 && (
                                                                        <p className="text-muted" style={{ fontSize: '0.8rem', margin: '0 0 8px' }}>No fields. Add fields to customize this block.</p>
                                                                    )}
                                                                    {(block.fields ?? []).map((f: BlockField) => (
                                                                        <div key={f.id} className="block-field-row">
                                                                            <span className="block-field-row__label">{f.label}</span>
                                                                            <span className="block-field-row__type">{f.type}</span>
                                                                            <button
                                                                                className="btn btn--icon btn--danger"
                                                                                onClick={() => dispatch({ type: 'REMOVE_BLOCK_FIELD', templateId: template.id, blockId: block.id, fieldId: f.id })}
                                                                            >
                                                                                <HiOutlineTrash />
                                                                            </button>
                                                                        </div>
                                                                    ))}
                                                                    {addingFieldBlock === block.id ? (
                                                                        <div className="block-field-add">
                                                                            <input
                                                                                className="form-input"
                                                                                placeholder="Field label"
                                                                                value={blockFieldLabel}
                                                                                onChange={(e) => setBlockFieldLabel(e.target.value)}
                                                                                autoFocus
                                                                            />
                                                                            <select className="form-select" value={blockFieldType} onChange={(e) => setBlockFieldType(e.target.value as BlockField['type'])}>
                                                                                <option value="text">Text</option>
                                                                                <option value="number">Number</option>
                                                                                <option value="date">Date</option>
                                                                                <option value="textarea">Textarea</option>
                                                                            </select>
                                                                            <button className="btn btn--secondary btn--sm" onClick={() => addFieldToBlock(block.id)} disabled={!blockFieldLabel.trim()}>
                                                                                Add
                                                                            </button>
                                                                            <button className="btn btn--ghost btn--sm" onClick={() => setAddingFieldBlock(null)}>×</button>
                                                                        </div>
                                                                    ) : (
                                                                        <button className="btn btn--ghost btn--sm" onClick={() => setAddingFieldBlock(block.id)}>
                                                                            <HiOutlinePlus /> Add Field
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </Draggable>
                                            ))}
                                            {provided.placeholder}
                                        </div>
                                    )}
                                </Droppable>
                            </DragDropContext>
                        ) : (
                            <div className="block-list">
                                {displayBlocks.map((block: Block) => (
                                    <div key={block.id} className="block-item">
                                        <span className="block-item__handle" style={{ cursor: 'default' }}>
                                            <HiOutlineMenu />
                                        </span>
                                        <span className={`block-item__label ${!block.visible ? 'block-item__label--hidden' : ''}`}>
                                            {block.label}
                                        </span>
                                        <span className={`badge ${block.visible ? 'badge--approved' : 'badge--draft'}`}>
                                            {block.visible ? 'Visible' : 'Hidden'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Add Block Form */}
                        {viewMode === 'custom' && (
                            <div className="add-block">
                                <h4>Add Custom Block</h4>
                                <input
                                    className="form-input"
                                    placeholder="Block label (e.g. Terms & Conditions)"
                                    value={newBlockLabel}
                                    onChange={(e) => setNewBlockLabel(e.target.value)}
                                />
                                <textarea
                                    className="form-input form-textarea"
                                    placeholder="Block content (optional)"
                                    value={newBlockContent}
                                    onChange={(e) => setNewBlockContent(e.target.value)}
                                    rows={2}
                                />
                                <button className="btn btn--secondary" onClick={addBlock} disabled={!newBlockLabel.trim()}>
                                    <HiOutlinePlus /> Add Block
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Custom Fields Card */}
                    <div className="card">
                        <h3 className="card__title">
                            <HiOutlinePencil /> Custom Fields
                            <span className="badge badge--version">{shipment.customFields.length} fields</span>
                        </h3>

                        {shipment.customFields.length > 0 && (
                            <div className="custom-fields-list">
                                {shipment.customFields.map((field: CustomField) => (
                                    <div key={field.id} className="custom-field-item">
                                        <label className="form-label">{field.label}</label>
                                        <div className="custom-field-item__row">
                                            {field.type === 'textarea' ? (
                                                <textarea
                                                    className="form-input form-textarea"
                                                    value={field.value}
                                                    rows={2}
                                                    onChange={(e) =>
                                                        dispatch({ type: 'UPDATE_CUSTOM_FIELD', shipmentId: shipment.id, fieldId: field.id, value: e.target.value })
                                                    }
                                                />
                                            ) : (
                                                <input
                                                    className="form-input"
                                                    type={field.type}
                                                    value={field.value}
                                                    onChange={(e) =>
                                                        dispatch({ type: 'UPDATE_CUSTOM_FIELD', shipmentId: shipment.id, fieldId: field.id, value: e.target.value })
                                                    }
                                                />
                                            )}
                                            <button
                                                className="btn btn--icon btn--danger"
                                                title="Remove field"
                                                onClick={() => dispatch({ type: 'REMOVE_CUSTOM_FIELD', shipmentId: shipment.id, fieldId: field.id })}
                                            >
                                                <HiOutlineTrash />
                                            </button>
                                        </div>
                                        <span className="custom-field-item__type">{field.type}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {shipment.customFields.length === 0 && (
                            <p className="text-muted" style={{ marginBottom: 'var(--space-md)', fontSize: '0.85rem' }}>
                                No custom fields yet. Add fields that will appear on your document.
                            </p>
                        )}

                        <div className="add-block">
                            <h4>Add Custom Field</h4>
                            <div className="custom-field-form">
                                <input
                                    className="form-input"
                                    placeholder="Field label (e.g. PO Number, Incoterm)"
                                    value={newFieldLabel}
                                    onChange={(e) => setNewFieldLabel(e.target.value)}
                                />
                                <select
                                    className="form-select"
                                    value={newFieldType}
                                    onChange={(e) => setNewFieldType(e.target.value as CustomField['type'])}
                                >
                                    <option value="text">Text</option>
                                    <option value="number">Number</option>
                                    <option value="date">Date</option>
                                    <option value="textarea">Textarea</option>
                                </select>
                                <input
                                    className="form-input"
                                    placeholder="Default value (optional)"
                                    value={newFieldValue}
                                    onChange={(e) => setNewFieldValue(e.target.value)}
                                />
                                <button className="btn btn--secondary" onClick={addCustomField} disabled={!newFieldLabel.trim()}>
                                    <HiOutlinePlus /> Add Field
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Right: Live Preview ── */}
                <div className="tmpl-editor__right">
                    <div className="card">
                        <h3 className="card__title">Live Preview</h3>
                        <div className="tmpl-preview">
                            {displayBlocks.filter((b: Block) => b.visible).map((b: Block) => (
                                <div key={b.id} className="tmpl-preview__block slide-in">
                                    <span className="tmpl-preview__label">
                                        {b.label}
                                        {b.type === 'custom' && <span className="badge badge--custom">Custom</span>}
                                    </span>
                                    <div className="tmpl-preview__bar" />
                                    <div className="tmpl-preview__bar tmpl-preview__bar--short" />
                                </div>
                            ))}

                            {shipment.customFields.length > 0 && (
                                <div className="tmpl-preview__section">
                                    <span className="tmpl-preview__section-title">Custom Fields</span>
                                    {shipment.customFields.map((f: CustomField) => (
                                        <div key={f.id} className="tmpl-preview__field">
                                            <span className="tmpl-preview__field-label">{f.label}</span>
                                            <span className="tmpl-preview__field-value">{f.value || '—'}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {displayBlocks.filter((b: Block) => b.visible).length === 0 && shipment.customFields.length === 0 && (
                                <p className="text-center text-muted">No visible blocks or custom fields.</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div >
    );
}
