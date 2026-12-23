import {
  TrainingEnrollmentRecord,
  TrainingFocus,
  TrainingModality,
} from "../data/studioData";
import { formatPhoneInput, isValidPhone } from "./booking";

export interface TrainingFormInput {
  studentName: string;
  phone: string;
  modality: TrainingModality;
  focus: TrainingFocus;
  experienceLevel: string;
}

export interface TrainingValidationErrors {
  studentName?: string;
  phone?: string;
  experienceLevel?: string;
}

export function validateTrainingInput(
  input: TrainingFormInput
): TrainingValidationErrors {
  const errors: TrainingValidationErrors = {};

  if (!input.studentName || input.studentName.trim().length < 3) {
    errors.studentName = "Informe seu nome completo (mínimo 3 caracteres).";
  }

  if (!isValidPhone(input.phone)) {
    errors.phone = "Informe um WhatsApp ou telefone válido com DDD.";
  }

  if (!input.experienceLevel || input.experienceLevel.trim().length === 0) {
    errors.experienceLevel = "Selecione seu momento profissional atual.";
  }

  return errors;
}

export function createTrainingEnrollmentRecord(
  input: TrainingFormInput,
  existingCount: number,
  nowIso: string = new Date().toISOString()
): TrainingEnrollmentRecord {
  const seq = String(existingCount + 1).padStart(3, "0");
  return {
    id: `trn-${Date.now()}-${seq}`,
    protocol: `SEJ-2026-${seq}`,
    studentName: input.studentName.trim(),
    phone: formatPhoneInput(input.phone),
    modality: input.modality,
    focus: input.focus,
    experienceLevel: input.experienceLevel,
    status: "Pendente",
    createdAt: nowIso,
  };
}
