import {
  DEFAULT_SERVICE_PRICING,
  PriceDisplayMode,
  SERVICES_CATALOG,
  ServiceId,
  ServicePricingMap,
  ServiceSizePrice,
  VehicleSize,
} from "../data/studioData";

export function formatBrlInteger(value: number): string {
  const rounded = Math.max(0, Math.round(value));
  return rounded.toLocaleString("pt-BR");
}

export function formatServicePriceLabel(
  serviceId: ServiceId,
  min: number,
  max: number,
  mode: PriceDisplayMode
): string {
  const safeMin = Math.max(0, Math.round(min));
  const safeMax = Math.max(safeMin, Math.round(max));

  if (mode === "starting_from") {
    const suffix = serviceId === "ppf" ? " (Frontal)" : "";
    return `A partir de R$ ${formatBrlInteger(safeMin)}${suffix}`;
  }

  if (mode === "fixed" || safeMin === safeMax) {
    return `R$ ${formatBrlInteger(safeMin)}`;
  }

  return `R$ ${formatBrlInteger(safeMin)} a R$ ${formatBrlInteger(safeMax)}`;
}

export function buildSizePriceEntry(
  serviceId: ServiceId,
  min: number,
  max: number,
  mode: PriceDisplayMode
): ServiceSizePrice {
  const safeMin = Math.max(0, Math.round(min));
  const safeMax = mode === "fixed" ? safeMin : Math.max(safeMin, Math.round(max));
  return {
    min: safeMin,
    max: safeMax,
    mode,
    label: formatServicePriceLabel(serviceId, safeMin, safeMax, mode),
  };
}

export function applyPercentageToServicePricing(
  pricing: ServicePricingMap,
  percentageDelta: number
): ServicePricingMap {
  const multiplier = 1 + percentageDelta / 100;
  const next = {} as ServicePricingMap;

  for (const service of SERVICES_CATALOG) {
    const id = service.id;
    const current = pricing[id] ?? DEFAULT_SERVICE_PRICING[id];
    const sizes: VehicleSize[] = ["hatch_sedan", "suv_picape"];
    next[id] = {
      hatch_sedan: current.hatch_sedan,
      suv_picape: current.suv_picape,
    };

    for (const size of sizes) {
      const entry = current[size];
      const adjustedMin = Math.max(
        10,
        Math.round((entry.min * multiplier) / 10) * 10
      );
      const adjustedMax =
        entry.mode === "fixed"
          ? adjustedMin
          : Math.max(
              adjustedMin,
              Math.round((entry.max * multiplier) / 10) * 10
            );
      next[id][size] = buildSizePriceEntry(
        id,
        adjustedMin,
        adjustedMax,
        entry.mode
      );
    }
  }

  return next;
}

export function validateServicePricingMap(
  pricing: ServicePricingMap
): string | null {
  for (const service of SERVICES_CATALOG) {
    const entryBySize = pricing[service.id];
    if (!entryBySize) {
      return `Preços ausentes para o serviço ${service.name}.`;
    }
    for (const size of ["hatch_sedan", "suv_picape"] as const) {
      const item = entryBySize[size];
      if (
        !item ||
        !Number.isFinite(item.min) ||
        !Number.isFinite(item.max) ||
        item.min < 10 ||
        item.min > 100000
      ) {
        return `Valor inválido para ${service.name}.`;
      }
      if (item.mode !== "fixed" && item.max < item.min) {
        return `O valor máximo não pode ser menor que o mínimo em ${service.name}.`;
      }
    }
  }
  return null;
}

export function cloneServicePricingMap(
  pricing: ServicePricingMap
): ServicePricingMap {
  const copy = {} as ServicePricingMap;
  for (const service of SERVICES_CATALOG) {
    const src = pricing[service.id] ?? DEFAULT_SERVICE_PRICING[service.id];
    copy[service.id] = {
      hatch_sedan: { ...src.hatch_sedan },
      suv_picape: { ...src.suv_picape },
    };
  }
  return copy;
}
