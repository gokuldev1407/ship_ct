import React, { createContext, useContext, useReducer, type ReactNode } from 'react';
import {
    type Customer, type Template, type Shipment, type Block, type DocStatusEntry, type CustomField, type BlockField,
    initialCustomers, initialTemplates, initialShipments,
    STAGE_FIELDS, STAGES, type StageName,
} from '../data/mockData';

/* ───── State Shape ───── */
export interface AppState {
    customers: Customer[];
    templates: Template[];
    shipments: Shipment[];
    currentShipmentId: string | null;
}

const initialState: AppState = {
    customers: initialCustomers,
    templates: initialTemplates,
    shipments: initialShipments,
    currentShipmentId: null,
};

/* ───── Actions ───── */
type Action =
    | { type: 'SET_CURRENT_SHIPMENT'; id: string | null }
    | { type: 'CREATE_SHIPMENT'; shipment: Shipment }
    | { type: 'UPDATE_SHIPMENT'; shipment: Shipment }
    | { type: 'UPDATE_TEMPLATE'; template: Template }
    | { type: 'SAVE_TEMPLATE_VERSION'; templateId: string }
    | { type: 'TOGGLE_STAGE_FIELD'; shipmentId: string; stage: string; field: string }
    | { type: 'UPDATE_DOC_STATUS'; shipmentId: string; status: string; note?: string }
    | { type: 'ADD_TEMPLATE_BLOCK'; templateId: string; block: Block }
    | { type: 'REMOVE_TEMPLATE_BLOCK'; templateId: string; blockId: string }
    | { type: 'TOGGLE_BLOCK_VISIBILITY'; templateId: string; blockId: string }
    | { type: 'REORDER_BLOCKS'; templateId: string; blocks: Block[] }
    | { type: 'ASSIGN_CUSTOMER'; templateId: string; customerId: string }
    | { type: 'UNASSIGN_CUSTOMER'; templateId: string; customerId: string }
    | { type: 'ADD_CUSTOM_FIELD'; shipmentId: string; field: CustomField }
    | { type: 'UPDATE_CUSTOM_FIELD'; shipmentId: string; fieldId: string; value: string }
    | { type: 'REMOVE_CUSTOM_FIELD'; shipmentId: string; fieldId: string }
    | { type: 'CREATE_TEMPLATE'; template: Template }
    | { type: 'SAVE_SHIPMENT_AS_TEMPLATE'; template: Template }
    | { type: 'ADD_BLOCK_FIELD'; templateId: string; blockId: string; field: BlockField }
    | { type: 'UPDATE_BLOCK_FIELD'; templateId: string; blockId: string; fieldId: string; value: string }
    | { type: 'REMOVE_BLOCK_FIELD'; templateId: string; blockId: string; fieldId: string };

/* ───── Reducer ───── */
function appReducer(state: AppState, action: Action): AppState {
    switch (action.type) {
        case 'SET_CURRENT_SHIPMENT':
            return { ...state, currentShipmentId: action.id };

        case 'CREATE_SHIPMENT':
            return { ...state, shipments: [...state.shipments, action.shipment], currentShipmentId: action.shipment.id };

        case 'UPDATE_SHIPMENT':
            return {
                ...state,
                shipments: state.shipments.map((s) => (s.id === action.shipment.id ? action.shipment : s)),
            };

        case 'UPDATE_TEMPLATE':
            return {
                ...state,
                templates: state.templates.map((t) => (t.id === action.template.id ? action.template : t)),
            };

        case 'SAVE_TEMPLATE_VERSION': {
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId ? { ...t, version: t.version + 1 } : t
                ),
            };
        }

        case 'TOGGLE_STAGE_FIELD': {
            return {
                ...state,
                shipments: state.shipments.map((s) => {
                    if (s.id !== action.shipmentId) return s;
                    const stage = s.stages[action.stage];
                    const newFields = { ...stage.fields, [action.field]: !stage.fields[action.field] };
                    const allComplete = Object.values(newFields).every(Boolean);
                    return {
                        ...s,
                        stages: { ...s.stages, [action.stage]: { completed: allComplete, fields: newFields } },
                    };
                }),
            };
        }

        case 'UPDATE_DOC_STATUS': {
            return {
                ...state,
                shipments: state.shipments.map((s) => {
                    if (s.id !== action.shipmentId) return s;
                    const entry: DocStatusEntry = {
                        status: action.status,
                        timestamp: new Date().toISOString(),
                        note: action.note,
                    };
                    return { ...s, docStatus: action.status, docHistory: [...s.docHistory, entry] };
                }),
            };
        }

        case 'ADD_TEMPLATE_BLOCK':
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId ? { ...t, blocks: [...t.blocks, action.block] } : t
                ),
            };

        case 'REMOVE_TEMPLATE_BLOCK':
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId ? { ...t, blocks: t.blocks.filter((b) => b.id !== action.blockId) } : t
                ),
            };

        case 'TOGGLE_BLOCK_VISIBILITY':
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId
                        ? { ...t, blocks: t.blocks.map((b) => (b.id === action.blockId ? { ...b, visible: !b.visible } : b)) }
                        : t
                ),
            };

        case 'REORDER_BLOCKS':
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId ? { ...t, blocks: action.blocks } : t
                ),
            };

        case 'ASSIGN_CUSTOMER':
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId
                        ? { ...t, assignedCustomers: [...t.assignedCustomers, action.customerId] }
                        : t
                ),
            };

        case 'UNASSIGN_CUSTOMER':
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId
                        ? { ...t, assignedCustomers: t.assignedCustomers.filter((c) => c !== action.customerId) }
                        : t
                ),
            };

        case 'ADD_CUSTOM_FIELD':
            return {
                ...state,
                shipments: state.shipments.map((s) =>
                    s.id === action.shipmentId
                        ? { ...s, customFields: [...s.customFields, action.field] }
                        : s
                ),
            };

        case 'UPDATE_CUSTOM_FIELD':
            return {
                ...state,
                shipments: state.shipments.map((s) =>
                    s.id === action.shipmentId
                        ? {
                            ...s,
                            customFields: s.customFields.map((f) =>
                                f.id === action.fieldId ? { ...f, value: action.value } : f
                            ),
                        }
                        : s
                ),
            };

        case 'REMOVE_CUSTOM_FIELD':
            return {
                ...state,
                shipments: state.shipments.map((s) =>
                    s.id === action.shipmentId
                        ? { ...s, customFields: s.customFields.filter((f) => f.id !== action.fieldId) }
                        : s
                ),
            };

        case 'CREATE_TEMPLATE':
            return { ...state, templates: [...state.templates, action.template] };

        case 'SAVE_SHIPMENT_AS_TEMPLATE':
            return { ...state, templates: [...state.templates, action.template] };

        case 'ADD_BLOCK_FIELD':
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId
                        ? {
                            ...t,
                            blocks: t.blocks.map((b) =>
                                b.id === action.blockId
                                    ? { ...b, fields: [...(b.fields ?? []), action.field] }
                                    : b
                            ),
                        }
                        : t
                ),
            };

        case 'UPDATE_BLOCK_FIELD':
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId
                        ? {
                            ...t,
                            blocks: t.blocks.map((b) =>
                                b.id === action.blockId
                                    ? {
                                        ...b,
                                        fields: (b.fields ?? []).map((f) =>
                                            f.id === action.fieldId ? { ...f, value: action.value } : f
                                        ),
                                    }
                                    : b
                            ),
                        }
                        : t
                ),
            };

        case 'REMOVE_BLOCK_FIELD':
            return {
                ...state,
                templates: state.templates.map((t) =>
                    t.id === action.templateId
                        ? {
                            ...t,
                            blocks: t.blocks.map((b) =>
                                b.id === action.blockId
                                    ? { ...b, fields: (b.fields ?? []).filter((f) => f.id !== action.fieldId) }
                                    : b
                            ),
                        }
                        : t
                ),
            };

        default:
            return state;
    }
}

/* ───── Helpers ───── */
export function getCompletionPercentage(shipment: Shipment): number {
    let total = 0;
    let done = 0;
    STAGES.forEach((stage) => {
        const s = shipment.stages[stage];
        if (s) {
            const fields = Object.values(s.fields);
            total += fields.length;
            done += fields.filter(Boolean).length;
        }
    });
    return total === 0 ? 0 : Math.round((done / total) * 100);
}

export function getMissingFields(shipment: Shipment, stage: string): string[] {
    const s = shipment.stages[stage];
    if (!s) return [];
    return Object.entries(s.fields)
        .filter(([, v]) => !v)
        .map(([k]) => k);
}

export function canFinalApprove(shipment: Shipment): { ok: boolean; reasons: string[] } {
    const reasons: string[] = [];
    STAGES.forEach((stage) => {
        if (!shipment.stages[stage]?.completed) {
            reasons.push(`Stage "${stage}" is not complete`);
        }
    });
    if (!shipment.blNumber.trim()) reasons.push('BL Number is required');
    if (shipment.docHistory.length < 1) reasons.push('At least one document must be generated');
    return { ok: reasons.length === 0, reasons };
}

/* ───── Context ───── */
const AppContext = createContext<{
    state: AppState;
    dispatch: React.Dispatch<Action>;
}>({ state: initialState, dispatch: () => null });

export function AppProvider({ children }: { children: ReactNode }) {
    const [state, dispatch] = useReducer(appReducer, initialState);
    return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export function useApp() {
    return useContext(AppContext);
}
