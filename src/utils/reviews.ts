import { SERVICES_CATALOG, ServiceId, ServiceReviewRecord } from "../data/studioData";

export interface ReviewFormInput {
  clientName: string;
  vehicleModel: string;
  serviceId: ServiceId;
  rating: number;
  message: string;
}

export interface ReviewValidationErrors {
  clientName?: string;
  vehicleModel?: string;
  serviceId?: string;
  rating?: string;
  message?: string;
}

export interface ReviewStats {
  total: number;
  average: number;
  fiveStarShare: number;
}

export function validateReviewInput(
  input: ReviewFormInput
): ReviewValidationErrors {
  const errors: ReviewValidationErrors = {};

  const name = input.clientName.trim();
  if (name.length < 2 || name.length > 80) {
    errors.clientName = "Informe seu nome (mínimo 2 caracteres).";
  }

  const model = input.vehicleModel.trim();
  if (model.length < 2 || model.length > 60) {
    errors.vehicleModel = "Informe o modelo do veículo (ex: Jeep Compass).";
  }

  const validService = SERVICES_CATALOG.some((s) => s.id === input.serviceId);
  if (!validService) {
    errors.serviceId = "Selecione o serviço realizado.";
  }

  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    errors.rating = "Escolha uma nota de 1 a 5 estrelas.";
  }

  const msg = input.message.trim();
  if (msg.length < 8) {
    errors.message = "Escreva um comentário com pelo menos 8 caracteres.";
  } else if (msg.length > 500) {
    errors.message = "O comentário pode ter no máximo 500 caracteres.";
  }

  return errors;
}

export function calculateReviewStats(
  reviews: ServiceReviewRecord[]
): ReviewStats {
  if (reviews.length === 0) {
    return { total: 0, average: 5, fiveStarShare: 100 };
  }
  const sum = reviews.reduce((acc, item) => acc + item.rating, 0);
  const fiveCount = reviews.filter((item) => item.rating === 5).length;
  return {
    total: reviews.length,
    average: Math.round((sum / reviews.length) * 10) / 10,
    fiveStarShare: Math.round((fiveCount / reviews.length) * 100),
  };
}

export function filterReviewsByService(
  reviews: ServiceReviewRecord[],
  serviceFilter: ServiceId | "todos"
): ServiceReviewRecord[] {
  if (serviceFilter === "todos") {
    return reviews;
  }
  return reviews.filter((item) => item.serviceId === serviceFilter);
}
