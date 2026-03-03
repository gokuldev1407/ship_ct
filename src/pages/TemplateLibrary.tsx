import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { initialTemplates, type Block, type BlockField } from '../data/mockData';
import {
    HiOutlineTemplate,
    HiOutlineEye,
    HiOutlineEyeOff,
    HiOutlinePencil,
    HiOutlineSearch,
    HiOutlineChevronDown,
    HiOutlineChevronUp,
} from 'react-icons/hi';

export default function TemplateLibrary() {
    const { state, dispatch } = useApp();
    const navigate = useNavigate();
    const [filter, setFilter] = useState('');
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const defaultTemplateIds = new Set(initialTemplates.map((t) => t.id));

    const defaultTemplates = state.templates.filter((t) => defaultTemplateIds.has(t.id));
    const customTemplates = state.templates.filter((t) => !defaultTemplateIds.has(t.id));

    const filterFn = (name: string) => name.toLowerCase().includes(filter.toLowerCase());

    return (
        <div className="tmpl-library fade-in">
            <div className="tmpl-library__header">
                <h2>Template Library</h2>
                <div className="search-box">
                    <HiOutlineSearch className="search-box__icon" />
                    <input
                        className="search-box__input"
                        placeholder="Search templates…"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    />
                </div>
            </div>

            {/* Default Templates Section */}
            <div className="tmpl-library__section">
                <h3 className="tmpl-library__section-title">
                    <HiOutlineTemplate /> Default Templates
                    <span className="badge badge--version">{defaultTemplates.length}</span>
                </h3>
                <div className="tmpl-library__grid">
                    {defaultTemplates.filter((t) => filterFn(t.name)).map((tmpl) => (
                        <TemplateCard
                            key={tmpl.id}
                            tmpl={tmpl}
                            isDefault={true}
                            expanded={expandedId === tmpl.id}
                            onToggle={() => setExpandedId(expandedId === tmpl.id ? null : tmpl.id)}
                            onEdit={() => navigate('/templates')}
                            onDelete={() => { }}
                            customers={state.customers}
                        />
                    ))}
                    {defaultTemplates.filter((t) => filterFn(t.name)).length === 0 && (
                        <p className="text-muted">No default templates match your search.</p>
                    )}
                </div>
            </div>

            {/* Custom Templates Section */}
            <div className="tmpl-library__section">
                <h3 className="tmpl-library__section-title">
                    <HiOutlinePencil /> Custom Templates
                    <span className="badge badge--version">{customTemplates.length}</span>
                </h3>
                {customTemplates.length === 0 && !filter && (
                    <div className="tmpl-library__empty">
                        <p className="text-muted">
                            No custom templates yet. Create one from <strong>Template Studio</strong> or save from a <strong>Shipment's Template Editor</strong>.
                        </p>
                    </div>
                )}
                <div className="tmpl-library__grid">
                    {customTemplates.filter((t) => filterFn(t.name)).map((tmpl) => (
                        <TemplateCard
                            key={tmpl.id}
                            tmpl={tmpl}
                            isDefault={false}
                            expanded={expandedId === tmpl.id}
                            onToggle={() => setExpandedId(expandedId === tmpl.id ? null : tmpl.id)}
                            onEdit={() => navigate('/templates')}
                            onDelete={() => dispatch({ type: 'REMOVE_TEMPLATE_BLOCK', templateId: tmpl.id, blockId: '' })}
                            customers={state.customers}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

function TemplateCard({
    tmpl,
    isDefault,
    expanded,
    onToggle,
    onEdit,
    customers,
}: {
    tmpl: any;
    isDefault: boolean;
    expanded: boolean;
    onToggle: () => void;
    onEdit: () => void;
    onDelete: () => void;
    customers: any[];
}) {
    const assignedNames = customers
        .filter((c: any) => tmpl.assignedCustomers.includes(c.id))
        .map((c: any) => c.name);

    return (
        <div className={`tmpl-card ${expanded ? 'tmpl-card--expanded' : ''}`}>
            <div className="tmpl-card__header" onClick={onToggle}>
                <div className="tmpl-card__info">
                    <h4 className="tmpl-card__name">
                        {tmpl.name}
                        {!isDefault && <span className="badge badge--custom">Custom</span>}
                    </h4>
                    <div className="tmpl-card__meta">
                        <span className="badge badge--version">v{tmpl.version}</span>
                        <span className="text-muted">{tmpl.blocks.length} blocks</span>
                        {tmpl.createdAt && (
                            <span className="text-muted">
                                Created {new Date(tmpl.createdAt).toLocaleDateString()}
                            </span>
                        )}
                    </div>
                </div>
                <div className="tmpl-card__actions">
                    <button className="btn btn--secondary btn--sm" onClick={(e) => { e.stopPropagation(); onEdit(); }}>
                        Edit in Studio
                    </button>
                    {expanded ? <HiOutlineChevronUp /> : <HiOutlineChevronDown />}
                </div>
            </div>

            {expanded && (
                <div className="tmpl-card__body slide-in">
                    {/* Assigned Customers */}
                    {assignedNames.length > 0 && (
                        <div className="tmpl-card__customers">
                            <strong>Assigned Customers:</strong>{' '}
                            {assignedNames.join(', ')}
                        </div>
                    )}

                    {/* Block Preview */}
                    <div className="tmpl-card__blocks">
                        <strong>Blocks</strong>
                        {tmpl.blocks.map((block: Block) => (
                            <div key={block.id} className="tmpl-card__block-item">
                                <span className={!block.visible ? 'text-muted' : ''}>
                                    {block.visible ? <HiOutlineEye /> : <HiOutlineEyeOff />}
                                    {' '}{block.label}
                                    {block.type === 'custom' && <span className="badge badge--custom">Custom</span>}
                                </span>
                                {block.fields && block.fields.length > 0 && (
                                    <div className="tmpl-card__block-fields">
                                        {block.fields.map((f: BlockField) => (
                                            <span key={f.id} className="tmpl-card__field-badge">
                                                {f.label}: {f.value || '—'}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Mini Preview */}
                    <div className="tmpl-card__preview">
                        <strong>Preview</strong>
                        <div className="tmpl-preview" style={{ minHeight: 'auto' }}>
                            {tmpl.blocks.filter((b: Block) => b.visible).map((b: Block) => (
                                <div key={b.id} className="tmpl-preview__block">
                                    <span className="tmpl-preview__label">{b.label}</span>
                                    <div className="tmpl-preview__bar" />
                                    <div className="tmpl-preview__bar tmpl-preview__bar--short" />
                                    {b.fields && b.fields.length > 0 && (
                                        <div style={{ marginTop: '4px' }}>
                                            {b.fields.map((f: BlockField) => (
                                                <div key={f.id} className="tmpl-preview__field">
                                                    <span className="tmpl-preview__field-label">{f.label}</span>
                                                    <span className="tmpl-preview__field-value">{f.value || '—'}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
