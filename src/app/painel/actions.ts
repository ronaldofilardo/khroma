'use server';

import type { FormState } from '@/lib/form-state';
import {
    createManagerAction as createMgr,
    updateManagerAction as updateMgr,
} from './actions/manager-actions';
import {
    createIntegratorAction as createInt,
    updateIntegratorAction as updateInt,
} from './actions/integrator-actions';
import {
    createCoordinatorAction as createCoord,
    createEmployeeAction as createEmp,
    setTeamMemberStatusAction as setMemberStatus,
} from './actions/team-actions';
import {
    transferPortfolioAction as transferPort,
    assignIntegratorAction as assignInt,
    toggleActorStatusAction as toggleStatus,
} from './actions/portfolio-actions';
import { logoutAction as logout } from './actions/auth-actions';

export async function createManagerAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return createMgr(prevState, formData);
}

export async function updateManagerAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return updateMgr(prevState, formData);
}

export async function createIntegratorAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return createInt(prevState, formData);
}

export async function updateIntegratorAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return updateInt(prevState, formData);
}

export async function createCoordinatorAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return createCoord(prevState, formData);
}

export async function createEmployeeAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return createEmp(prevState, formData);
}

export async function setTeamMemberStatusAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return setMemberStatus(prevState, formData);
}

export async function transferPortfolioAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return transferPort(prevState, formData);
}

export async function assignIntegratorAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return assignInt(prevState, formData);
}

export async function toggleActorStatusAction(prevState: FormState, formData: FormData): Promise<FormState> {
    return toggleStatus(prevState, formData);
}

export async function logoutAction(): Promise<void> {
    return logout();
}
