import { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Block, BlockField, Template } from '../data/mockData';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import {
    HiOutlineEye,
    HiOutlineEyeOff,
    HiOutlineTrash,
    HiOutlinePlus,
    HiOutlineSave,
    HiOutlineMenu,
    HiOutlineDocumentAdd,
    HiOutlineChevronDown,
    HiOutlineChevronUp,
} from 'react-icons/hi';

export default function TemplateStudio() {
    const { state, dispatch } = useApp();
    const [selectedId, setSelectedId] = useState(state.templates[0]?.id ?? '');
    const [newBlockLabel, setNewBlockLabel] = useState('');
    const [newBlockContent, setNewBlockContent] = useState('');
    const [showVersionToast, setShowVersionToast] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newTemplateName, setNewTemplateName] = useState('');
    const [expandedBlock, setExpandedBlock] = useState<string | null>(null);
    const [addingFieldBlock, setAddingFieldBlock] = useState<string | null>(null);
    const [newFieldLabel, setNewFieldLabel] = useState('');
    const [newFieldType, setNewFieldType] = useState<BlockField['type']>('text');

    const template = state.templates.find((t) => t.id === selectedId);

    function toggleVisibility(blockId: string) {
        if (!template) return;
        dispatch({ type: 'TOGGLE_BLOCK_VISIBILITY', templateId: template.id, blockId });
    }

    function removeBlock(blockId: string) {
        if (!template) return;
        dispatch({ type: 'REMOVE_TEMPLATE_BLOCK', templateId: template.id, blockId });
    }

    function addBlock() {
        if (!template || !newBlockLabel.trim()) return;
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

    function saveVersion() {
        if (!template) return;
        dispatch({ type: 'SAVE_TEMPLATE_VERSION', templateId: template.id });
        setShowVersionToast(true);
        setTimeout(() => setShowVersionToast(false), 3000);
    }

    function handleDragEnd(result: DropResult) {
        if (!result.destination || !template) return;
        const blocks = Array.from(template.blocks);
        const [moved] = blocks.splice(result.source.index, 1);
        blocks.splice(result.destination.index, 0, moved);
        dispatch({ type: 'REORDER_BLOCKS', templateId: template.id, blocks });
    }

    function toggleCustomer(customerId: string) {
        if (!template) return;
        if (template.assignedCustomers.includes(customerId)) {
            dispatch({ type: 'UNASSIGN_CUSTOMER', templateId: template.id, customerId });
        } else {
            dispatch({ type: 'ASSIGN_CUSTOMER', templateId: template.id, customerId });
        }
    }

    function createNewTemplate() {
        if (!newTemplateName.trim()) return;
        const newTmpl: Template = {
            id: `tmpl-${Date.now()}`,
            name: newTemplateName.trim(),
            version: 1,
            assignedCustomers: [],
            blocks: [
                { id: 'header', label: 'Header', visible: true, type: 'default' },
                { id: 'buyer', label: 'Buyer Info', visible: true, type: 'default' },
                { id: 'items', label: 'Item Table', visible: true, type: 'default' },
            ],
            isCustom: true,
            createdAt: new Date().toISOString(),
        };
        dispatch({ type: 'CREATE_TEMPLATE', template: newTmpl });
        setSelectedId(newTmpl.id);
        setNewTemplateName('');
        setShowCreateModal(false);
    }

    function addFieldToBlock(blockId: string) {
        if (!template || !newFieldLabel.trim()) return;
        const field: BlockField = {
            id: `bf-${Date.now()}`,
            label: newFieldLabel.trim(),
            value: '',
            type: newFieldType,
        };
        dispatch({ type: 'ADD_BLOCK_FIELD', templateId: template.id, blockId, field });
        setNewFieldLabel('');
        setNewFieldType('text');
        setAddingFieldBlock(null);
    }

    return (
        <div className="template-studio fade-in">
            {/* Toolbar */}
            <div className="template-studio__toolbar">
                <div className="form-group form-group--inline">
                    <label className="form-label">Template</label>
                    <select className="form-select" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
                        {state.templates.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.name} (v{t.version}){t.isCustom ? ' ★' : ''}
                            </option>
                        ))}
                    </select>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                    <button className="btn btn--secondary" onClick={() => setShowCreateModal(true)}>
                        <HiOutlineDocumentAdd /> Create New
                    </button>
                    <button className="btn btn--primary" onClick={saveVersion}>
                        <HiOutlineSave /> Save as v{template ? template.version + 1 : '?'}
                    </button>
                </div>
            </div>

            {showVersionToast && (
                <div className="toast toast--success slide-in">
                    ✓ Template saved as v{template?.version}
                </div>
            )}

            {template && (
                <div className="template-studio__grid">
                    {/* Block Editor */}
                    <div className="card">
                        <h3 className="card__title">
                            Blocks
                            <span className="badge badge--version">v{template.version}</span>
                        </h3>

                        <DragDropContext onDragEnd={handleDragEnd}>
                            <Droppable droppableId="blocks">
                                {(provided) => (
                                    <div className="block-list" ref={provided.innerRef} {...provided.droppableProps}>
                                        {template.blocks.map((block, index) => (
                                            <Draggable key={block.id} draggableId={block.id} index={index}>
                                                {(provided, snapshot) => (
                                                    <>
                                                        <div
                                                            className={`block-item ${snapshot.isDragging ? 'block-item--dragging' : ''}`}
                                                            ref={provided.innerRef}
                                                            {...provided.draggableProps}
                                                        >
                                                            <span {...provided.dragHandleProps} className="block-item__handle">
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
                                                                    {expandedBlock === block.id ? <HiOutlineChevronUp /> : <HiOutlineChevronDown />}
                                                                </button>
                                                                <button
                                                                    className="btn btn--icon"
                                                                    title={block.visible ? 'Hide' : 'Show'}
                                                                    onClick={() => toggleVisibility(block.id)}
                                                                >
                                                                    {block.visible ? <HiOutlineEye /> : <HiOutlineEyeOff />}
                                                                </button>
                                                                <button
                                                                    className="btn btn--icon btn--danger"
                                                                    title="Remove block"
                                                                    onClick={() => removeBlock(block.id)}
                                                                >
                                                                    <HiOutlineTrash />
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {/* Block Fields Expansion */}
                                                        {expandedBlock === block.id && (
                                                            <div className="block-fields-panel slide-in">
                                                                {(block.fields ?? []).length === 0 && (
                                                                    <p className="text-muted" style={{ fontSize: '0.8rem', margin: '0 0 8px' }}>No fields in this block.</p>
                                                                )}
                                                                {(block.fields ?? []).map((f) => (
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
                                                                            value={newFieldLabel}
                                                                            onChange={(e) => setNewFieldLabel(e.target.value)}
                                                                            autoFocus
                                                                        />
                                                                        <select className="form-select" value={newFieldType} onChange={(e) => setNewFieldType(e.target.value as BlockField['type'])}>
                                                                            <option value="text">Text</option>
                                                                            <option value="number">Number</option>
                                                                            <option value="date">Date</option>
                                                                            <option value="textarea">Textarea</option>
                                                                        </select>
                                                                        <button className="btn btn--secondary btn--sm" onClick={() => addFieldToBlock(block.id)} disabled={!newFieldLabel.trim()}>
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

                        {/* Add New Block */}
                        <div className="add-block">
                            <h4>Add Custom Block</h4>
                            <input
                                className="form-input"
                                placeholder="Block label"
                                value={newBlockLabel}
                                onChange={(e) => setNewBlockLabel(e.target.value)}
                            />
                            <textarea
                                className="form-input form-textarea"
                                placeholder="Block content (optional)"
                                value={newBlockContent}
                                onChange={(e) => setNewBlockContent(e.target.value)}
                                rows={3}
                            />
                            <button className="btn btn--secondary" onClick={addBlock} disabled={!newBlockLabel.trim()}>
                                <HiOutlinePlus /> Add Block
                            </button>
                        </div>
                    </div>

                    {/* Customer Assignment + Preview */}
                    <div>
                        <div className="card">
                            <h3 className="card__title">Assigned Customers</h3>
                            <div className="customer-list">
                                {state.customers.map((c) => (
                                    <label key={c.id} className="customer-item">
                                        <input
                                            type="checkbox"
                                            checked={template.assignedCustomers.includes(c.id)}
                                            onChange={() => toggleCustomer(c.id)}
                                        />
                                        <div>
                                            <strong>{c.name}</strong>
                                            <span className="text-muted">{c.country}</span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="card" style={{ marginTop: 'var(--space-lg)' }}>
                            <h3 className="card__title">Block Preview</h3>
                            <div className="tmpl-preview" style={{ minHeight: 'auto' }}>
                                {template.blocks.filter((b) => b.visible).map((b) => (
                                    <div key={b.id} className="tmpl-preview__block">
                                        <span className="tmpl-preview__label">
                                            {b.label}
                                            {b.type === 'custom' && <span className="badge badge--custom">Custom</span>}
                                        </span>
                                        <div className="tmpl-preview__bar" />
                                        <div className="tmpl-preview__bar tmpl-preview__bar--short" />
                                        {b.fields && b.fields.length > 0 && (
                                            <div style={{ marginTop: '4px' }}>
                                                {b.fields.map((f) => (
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
                </div>
            )}

            {/* Create New Template Modal */}
            {showCreateModal && (
                <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal__title">Create New Template</h2>
                        <div className="form-group">
                            <label className="form-label">Template Name</label>
                            <input
                                className="form-input"
                                placeholder="e.g. Packing List, Certificate of Origin"
                                value={newTemplateName}
                                onChange={(e) => setNewTemplateName(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: 'var(--space-md)' }}>
                            A new template will be created with default blocks (Header, Buyer Info, Item Table). You can customize it after creation.
                        </p>
                        <div className="modal__actions">
                            <button className="btn btn--ghost" onClick={() => setShowCreateModal(false)}>Cancel</button>
                            <button className="btn btn--primary" onClick={createNewTemplate} disabled={!newTemplateName.trim()}>
                                <HiOutlinePlus /> Create Template
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
