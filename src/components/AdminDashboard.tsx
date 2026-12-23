import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Camera,
  Car,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  GraduationCap,
  Images,
  Lock,
  LogOut,
  MessageSquareText,
  Percent,
  Phone,
  RotateCcw,
  Save,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  Wrench,
  XCircle,
} from "lucide-react";
import {
  AppointmentRecord,
  AppointmentStatus,
  BeforeAfterItem,
  DEFAULT_SERVICE_PRICING,
  PriceDisplayMode,
  SERVICES_CATALOG,
  SERVICE_STAGES,
  ServiceId,
  ServicePricingMap,
  ServiceReviewRecord,
  TrainingEnrollmentRecord,
  TrainingFocus,
  TrainingLeadStatus,
  TrainingModality,
  VehicleSize,
} from "../data/studioData";
import { filterAppointments } from "../utils/booking";
import {
  applyPercentageToServicePricing,
  buildSizePriceEntry,
  cloneServicePricingMap,
  validateServicePricingMap,
} from "../utils/pricing";
import { applyExcllusiveWatermarkToFile } from "../utils/watermark";
import {
  copyStageImageToClipboard,
  shareStageImageWithText,
} from "../utils/whatsapp";
import { AdminGalleryTab, CreateBeforeAfterPayload } from "./AdminGalleryTab";
import { AdminReviewsTab } from "./AdminReviewsTab";
import {
  AdminMaintenanceCalendarTab,
  MaintenanceUpdatePayload,
  MaintenanceWhatsAppPayload,
  MaintenanceWhatsAppResult,
} from "./AdminMaintenanceCalendarTab";
import type { AdminConfigState, StageUpdatePayload } from "../App";

export type AdminWorkspaceTab =
  | "vehicles"
  | "calendar"
  | "gallery"
  | "reviews"
  | "training"
  | "pricing";

export interface WhatsAppDispatchResult {
  ok: boolean;
  deliveryMode?: "cloud_api" | "whatsapp_link";
  whatsappUrl?: string;
  message?: string;
  stagePhotoUrls?: string[];
  error?: string;
}

interface AdminDashboardProps {
  isAdmin: boolean;
  adminConfig: AdminConfigState;
  appointments: AppointmentRecord[];
  trainingEnrollments: TrainingEnrollmentRecord[];
  servicePricing: ServicePricingMap;
  galleryItems: BeforeAfterItem[];
  reviews: ServiceReviewRecord[];
  isLoadingData: boolean;
  onExitToPublicSite: () => void;
  onAdminClaim: (
    password: string,
    confirmPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminLogin: (password: string) => Promise<{ ok: boolean; error?: string }>;
  onAdminLogout: () => Promise<void>;
  onAdminUpdateStage: (
    id: string,
    payload: StageUpdatePayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminUploadStagePhoto: (
    appointmentId: string,
    stageIndex: number,
    imageDataUrl: string,
    caption: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminDeleteStagePhoto: (
    appointmentId: string,
    photoId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminSendStageWhatsApp: (
    appointmentId: string,
    stageIndex: number
  ) => Promise<WhatsAppDispatchResult>;
  onAdminCreateGalleryItem: (
    payload: CreateBeforeAfterPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminDeleteGalleryItem: (
    id: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminDeleteReview: (
    id: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminUpdateTrainingStatus: (
    id: string,
    status: TrainingLeadStatus
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminSavePricing: (
    pricing: ServicePricingMap
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminUpdateMaintenance: (
    appointmentId: string,
    payload: MaintenanceUpdatePayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminSendMaintenanceWhatsApp: (
    appointmentId: string,
    payload: MaintenanceWhatsAppPayload
  ) => Promise<MaintenanceWhatsAppResult>;
}

const VEHICLE_STATUS_FILTERS: Array<AppointmentStatus | "Todos"> = [
  "Todos",
  "Agendado",
  "Em Execução",
  "Concluído",
  "Cancelado",
];

const EDITABLE_STATUSES: AppointmentStatus[] = [
  "Agendado",
  "Em Execução",
  "Concluído",
  "Cancelado",
];

const TRAINING_STATUS_OPTIONS: TrainingLeadStatus[] = [
  "Pendente",
  "Em Contato",
  "Confirmado",
  "Arquivado",
];

const FOCUS_LABELS: Record<TrainingFocus, string> = {
  completo: "Formação Completa (Execução, Precificação e Pós-Venda)",
  tecnico: "Execução Técnica (PPF, Polimento, Vitrificação e Lavagem)",
  gestao_pos_venda: "Precificação Estratégica, Vendas e Pós-Venda",
};

const PRICE_MODE_LABELS: Record<PriceDisplayMode, string> = {
  fixed: "Valor fixo",
  range: "Faixa (Mín–Máx)",
  starting_from: "A partir de",
};

function VehicleStatusBadge({ status }: { status: AppointmentStatus }) {
  if (status === "Concluído") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Concluído
      </span>
    );
  }
  if (status === "Em Execução") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B800]">
        <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
        Em Execução
      </span>
    );
  }
  if (status === "Cancelado") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Cancelado
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
      <Clock className="h-3.5 w-3.5 text-[#F5B800]" aria-hidden="true" />
      Agendado
    </span>
  );
}

function formatDatePtBr(iso: string): string {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function AdminDashboard({
  isAdmin,
  adminConfig,
  appointments,
  trainingEnrollments,
  servicePricing,
  galleryItems,
  reviews,
  isLoadingData,
  onExitToPublicSite,
  onAdminClaim,
  onAdminLogin,
  onAdminLogout,
  onAdminUpdateStage,
  onAdminUploadStagePhoto,
  onAdminDeleteStagePhoto,
  onAdminSendStageWhatsApp,
  onAdminCreateGalleryItem,
  onAdminDeleteGalleryItem,
  onAdminDeleteReview,
  onAdminUpdateTrainingStatus,
  onAdminSavePricing,
  onAdminUpdateMaintenance,
  onAdminSendMaintenanceWhatsApp,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminWorkspaceTab>("vehicles");

  // Auth form state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Vehicles tab state
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [vehicleStatusFilter, setVehicleStatusFilter] = useState<
    AppointmentStatus | "Todos"
  >("Todos");
  const [updatingVehicleId, setUpdatingVehicleId] = useState<string | null>(
    null
  );
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [vehicleActionError, setVehicleActionError] = useState<string | null>(
    null
  );

  // Per-vehicle stage photo attachment + WhatsApp notification state
  const [photoStageByVehicle, setPhotoStageByVehicle] = useState<
    Record<string, number>
  >({});
  const [photoCaptionByVehicle, setPhotoCaptionByVehicle] = useState<
    Record<string, string>
  >({});
  const [uploadingPhotoForId, setUploadingPhotoForId] = useState<string | null>(
    null
  );
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);
  const [sendingWhatsAppForId, setSendingWhatsAppForId] = useState<
    string | null
  >(null);
  const [whatsappResultByVehicle, setWhatsappResultByVehicle] = useState<
    Record<
      string,
      {
        deliveryMode: string;
        whatsappUrl?: string;
        message?: string;
        stagePhotoUrls: string[];
        stageIndex: number;
        statusFeedback?: string;
      }
    >
  >({});

  // Training leads tab state
  const [trainingSearch, setTrainingSearch] = useState("");
  const [modalityFilter, setModalityFilter] = useState<
    TrainingModality | "todas"
  >("todas");
  const [leadStatusFilter, setLeadStatusFilter] = useState<
    TrainingLeadStatus | "Todos"
  >("Todos");
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);
  const [trainingActionError, setTrainingActionError] = useState<string | null>(
    null
  );

  // Pricing tab state
  const [draftPricing, setDraftPricing] = useState<ServicePricingMap>(() =>
    cloneServicePricingMap(servicePricing)
  );
  const [customPercent, setCustomPercent] = useState("10");
  const [isSavingPricing, setIsSavingPricing] = useState(false);
  const [pricingFeedback, setPricingFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setDraftPricing(cloneServicePricingMap(servicePricing));
  }, [servicePricing]);

  const filteredVehicles = useMemo(
    () =>
      filterAppointments(appointments, vehicleSearch, vehicleStatusFilter),
    [appointments, vehicleSearch, vehicleStatusFilter]
  );

  const filteredTrainingLeads = useMemo(() => {
    const q = trainingSearch.trim().toLowerCase();
    return trainingEnrollments.filter((lead) => {
      if (modalityFilter !== "todas" && lead.modality !== modalityFilter) {
        return false;
      }
      if (leadStatusFilter !== "Todos" && lead.status !== leadStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        lead.studentName.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.protocol.toLowerCase().includes(q) ||
        lead.experienceLevel.toLowerCase().includes(q)
      );
    });
  }, [trainingEnrollments, trainingSearch, modalityFilter, leadStatusFilter]);

  const activeCarsCount = appointments.filter(
    (a) => a.status === "Agendado" || a.status === "Em Execução"
  ).length;
  const inProgressCarsCount = appointments.filter(
    (a) => a.status === "Em Execução"
  ).length;
  const pendingTrainingCount = trainingEnrollments.filter(
    (t) => t.status === "Pendente" || t.status === "Em Contato"
  ).length;

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);

    if (!adminConfig.configured) {
      if (password.trim().length < 6) {
        setAuthError("Defina uma senha com pelo menos 6 caracteres.");
        return;
      }
      if (password !== confirmPassword) {
        setAuthError("A confirmação de senha não confere.");
        return;
      }
    } else if (!password) {
      setAuthError("Informe a senha de administrador.");
      return;
    }

    setIsAuthenticating(true);
    const res = adminConfig.configured
      ? await onAdminLogin(password)
      : await onAdminClaim(password, confirmPassword);
    setIsAuthenticating(false);

    if (!res.ok) {
      setAuthError(res.error || "Não foi possível autenticar.");
      return;
    }

    setPassword("");
    setConfirmPassword("");
  }

  async function handleVehicleMutation(
    id: string,
    payload: StageUpdatePayload
  ) {
    setUpdatingVehicleId(id);
    setVehicleActionError(null);
    const res = await onAdminUpdateStage(id, payload);
    setUpdatingVehicleId(null);
    if (!res.ok) {
      setVehicleActionError(res.error || "Erro ao atualizar veículo.");
    }
  }

  async function handleStagePhotoFileSelect(
    record: AppointmentRecord,
    stageIdx: number,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setVehicleActionError(null);
    setUploadingPhotoForId(record.id);
    try {
      const watermarkedUrl = await applyExcllusiveWatermarkToFile(file);
      const caption = (photoCaptionByVehicle[record.id] ?? "").trim();
      const res = await onAdminUploadStagePhoto(
        record.id,
        stageIdx,
        watermarkedUrl,
        caption
      );
      if (!res.ok) {
        setVehicleActionError(res.error || "Não foi possível anexar a imagem.");
      } else {
        setPhotoCaptionByVehicle((prev) => ({ ...prev, [record.id]: "" }));
      }
    } catch (err) {
      setVehicleActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível processar a imagem selecionada."
      );
    } finally {
      setUploadingPhotoForId(null);
    }
  }

  async function handleStagePhotoDelete(
    appointmentId: string,
    photoId: string
  ) {
    setDeletingPhotoId(photoId);
    setVehicleActionError(null);
    const res = await onAdminDeleteStagePhoto(appointmentId, photoId);
    setDeletingPhotoId(null);
    if (!res.ok) {
      setVehicleActionError(res.error || "Não foi possível remover a foto.");
    }
  }

  async function handleStageWhatsAppDispatch(
    record: AppointmentRecord,
    stageIdx: number
  ) {
    setSendingWhatsAppForId(record.id);
    setVehicleActionError(null);
    const res = await onAdminSendStageWhatsApp(record.id, stageIdx);
    setSendingWhatsAppForId(null);

    if (!res.ok) {
      setVehicleActionError(
        res.error || "Não foi possível preparar a atualização no WhatsApp."
      );
      return;
    }

    const stagePhotoUrls = res.stagePhotoUrls ?? [];
    const deliveryMode = res.deliveryMode ?? "whatsapp_link";
    let statusFeedback = "";

    if (deliveryMode === "cloud_api" && stagePhotoUrls.length > 0) {
      statusFeedback =
        "Foto(s) com marca d'água e atualização exclusiva enviadas diretamente ao WhatsApp do cliente.";
    } else if (deliveryMode === "whatsapp_link" && stagePhotoUrls.length > 0) {
      const copied = await copyStageImageToClipboard(stagePhotoUrls[0]);
      statusFeedback = copied
        ? "Foto copiada automaticamente! Abra a conversa abaixo e cole (Ctrl+V) junto à saudação."
        : "Use os botões abaixo para enviar ou copiar a foto diretamente para o contato.";
    }

    setWhatsappResultByVehicle((prev) => ({
      ...prev,
      [record.id]: {
        deliveryMode,
        whatsappUrl: res.whatsappUrl,
        message: res.message,
        stagePhotoUrls,
        stageIndex: stageIdx,
        statusFeedback,
      },
    }));
  }

  async function handleDirectSharePhoto(
    record: AppointmentRecord,
    imageUrl: string,
    messageText: string,
    stageIdx: number
  ) {
    const fileName = `excllusive-${record.plate.toLowerCase()}-etapa-${stageIdx + 1}`;
    const outcome = await shareStageImageWithText(
      imageUrl,
      fileName,
      `Excllusive · ${record.vehicleModel} (${record.plate})`,
      messageText
    );
    if (outcome === "shared") {
      setWhatsappResultByVehicle((prev) => ({
        ...prev,
        [record.id]: {
          ...prev[record.id],
          statusFeedback: "Imagem e mensagem compartilhadas diretamente.",
        },
      }));
      return;
    }
    if (outcome === "unsupported") {
      const copied = await copyStageImageToClipboard(imageUrl);
      setWhatsappResultByVehicle((prev) => ({
        ...prev,
        [record.id]: {
          ...prev[record.id],
          statusFeedback: copied
            ? "Neste navegador, a foto foi copiada: clique em Abrir WhatsApp e cole a imagem."
            : "Baixe a imagem ao lado e anexe direto na conversa do WhatsApp.",
        },
      }));
    }
  }

  async function handleCopyStageImage(recordId: string, imageUrl: string) {
    const ok = await copyStageImageToClipboard(imageUrl);
    setWhatsappResultByVehicle((prev) => ({
      ...prev,
      [recordId]: {
        ...prev[recordId],
        statusFeedback: ok
          ? "Foto copiada para a área de transferência! Cole direto na conversa do WhatsApp."
          : "Use o botão Baixar Foto para anexar na conversa do WhatsApp.",
      },
    }));
  }

  async function handleTrainingStatusChange(
    id: string,
    status: TrainingLeadStatus
  ) {
    setUpdatingLeadId(id);
    setTrainingActionError(null);
    const res = await onAdminUpdateTrainingStatus(id, status);
    setUpdatingLeadId(null);
    if (!res.ok) {
      setTrainingActionError(res.error || "Erro ao atualizar solicitação.");
    }
  }

  function updateDraftPriceField(
    serviceId: ServiceId,
    size: VehicleSize,
    field: "min" | "max" | "mode",
    value: number | PriceDisplayMode
  ) {
    setPricingFeedback(null);
    setDraftPricing((prev) => {
      const next = cloneServicePricingMap(prev);
      const current = next[serviceId][size];
      const nextMode =
        field === "mode" ? (value as PriceDisplayMode) : current.mode;
      const nextMin =
        field === "min"
          ? Math.max(0, Math.round(Number(value) || 0))
          : current.min;
      const nextMax =
        field === "max"
          ? Math.max(0, Math.round(Number(value) || 0))
          : current.max;

      next[serviceId][size] = buildSizePriceEntry(
        serviceId,
        nextMin,
        nextMax,
        nextMode
      );
      return next;
    });
  }

  function handleApplyPercent(percent: number) {
    if (!Number.isFinite(percent) || percent < -80 || percent > 300) {
      setPricingFeedback({
        type: "error",
        text: "Informe um percentual entre -80% e +300%.",
      });
      return;
    }
    setPricingFeedback(null);
    setDraftPricing((prev) => applyPercentageToServicePricing(prev, percent));
  }

  async function handleSavePricing() {
    const err = validateServicePricingMap(draftPricing);
    if (err) {
      setPricingFeedback({ type: "error", text: err });
      return;
    }

    setIsSavingPricing(true);
    setPricingFeedback(null);
    const res = await onAdminSavePricing(draftPricing);
    setIsSavingPricing(false);

    if (!res.ok) {
      setPricingFeedback({
        type: "error",
        text: res.error || "Não foi possível salvar os valores.",
      });
      return;
    }

    setPricingFeedback({
      type: "success",
      text: "Valores atualizados automaticamente no catálogo, no agendamento e no chat 24h.",
    });
  }

  return (
    <div
      data-testid="admin-workspace"
      className="min-h-screen bg-[#09090B] text-zinc-100"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090B]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#F5B800] whitespace-nowrap">
              EXCLLUSIVE
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-zinc-700">
              /
            </span>
            <span className="hidden sm:inline text-sm font-medium text-zinc-300 truncate">
              Área do Administrador
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onExitToPublicSite}
              aria-label="Ver Site Público"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#101014] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sm:hidden">Site</span>
              <span className="hidden sm:inline">Ver Site Público</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={onAdminLogout}
                aria-label="Sair do Admin"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#F5B800]/50 bg-[#1B180B] px-3 py-1.5 text-xs font-semibold text-[#F5B800] hover:bg-[#F5B800] hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sm:hidden">Sair</span>
                <span className="hidden sm:inline">Sair do Admin</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {!isAdmin ? (
          <div className="mx-auto max-w-md rounded-2xl border border-zinc-800 bg-[#101014] p-6 sm:p-8">
            <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F5B800]/30 bg-[#1B180B]">
                <Lock className="h-5 w-5 text-[#F5B800]" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-zinc-50">
                  {adminConfig.configured
                    ? "Acesso do Administrador"
                    : "Primeiro Acesso · Criar Senha"}
                </h1>
                <p className="text-xs text-zinc-400">
                  Excllusive Embelezamento Automotivo
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm text-zinc-300 leading-relaxed">
              {adminConfig.configured
                ? "Entre com sua senha de administrador para gerenciar etapas de todos os carros, visualizar solicitações de treinamento e editar valores de serviços."
                : "Nenhuma senha administrativa foi configurada ainda. Defina uma senha (mínimo 6 caracteres) para proteger o painel administrativo."}
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-workspace-password"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  {adminConfig.configured
                    ? "Senha de administrador"
                    : "Nova senha de administrador"}
                </label>
                <input
                  id="admin-workspace-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  autoComplete={
                    adminConfig.configured ? "current-password" : "new-password"
                  }
                  className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                />
              </div>

              {!adminConfig.configured && (
                <div>
                  <label
                    htmlFor="admin-workspace-confirm-password"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Confirmar senha
                  </label>
                  <input
                    id="admin-workspace-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••"
                    autoComplete="new-password"
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                  />
                </div>
              )}

              {authError && (
                <p role="alert" className="text-xs text-rose-400">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full min-h-[46px] rounded-lg bg-[#F5B800] px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-[#FACC15] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isAuthenticating
                  ? "Validando..."
                  : adminConfig.configured
                  ? "Entrar no Painel Admin"
                  : "Definir senha e entrar"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Heading + Active Session Info */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B800]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Sessão Administrativa Autenticada
                </p>
                <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50">
                  Gestão do Estúdio Excllusive
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Gerencie etapas de todos os veículos, solicitações do método Seja
                  Excllusivo e tabela automática de preços.
                </p>
              </div>
            </div>

            {/* 4-column Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-zinc-800 bg-[#101014] p-4 sm:p-5">
                <p className="text-xs text-zinc-400">Veículos Registrados</p>
                <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-zinc-50">
                  {appointments.length}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {activeCarsCount} ativos ou agendados
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-[#101014] p-4 sm:p-5">
                <p className="text-xs text-zinc-400">Em Execução no Estúdio</p>
                <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#F5B800]">
                  {inProgressCarsCount}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Etapas em andamento
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-[#101014] p-4 sm:p-5">
                <p className="text-xs text-zinc-400">Vagas em Treinamentos</p>
                <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-zinc-50">
                  {trainingEnrollments.length}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {pendingTrainingCount} aguardando retorno
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-[#101014] p-4 sm:p-5">
                <p className="text-xs text-zinc-400">Catálogo de Serviços</p>
                <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-zinc-50">
                  {SERVICES_CATALOG.length}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Preços sincronizados no site
                </p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div
              role="tablist"
              aria-label="Módulos do Administrador"
              className="flex flex-wrap gap-2 rounded-xl border border-zinc-800 bg-[#101014] p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "vehicles"}
                onClick={() => setActiveTab("vehicles")}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "vehicles"
                    ? "bg-[#F5B800] text-zinc-950"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
                }`}
              >
                <Car className="h-4 w-4" aria-hidden="true" />
                Etapas dos Carros ({appointments.length})
              </button>

              <button
                type="button"
                role="tab"
                data-testid="admin-tab-calendar"
                aria-selected={activeTab === "calendar"}
                onClick={() => setActiveTab("calendar")}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "calendar"
                    ? "bg-[#F5B800] text-zinc-950"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
                }`}
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Calendário &amp; Pós-Venda
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "gallery"}
                onClick={() => setActiveTab("gallery")}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "gallery"
                    ? "bg-[#F5B800] text-zinc-950"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
                }`}
              >
                <Images className="h-4 w-4" aria-hidden="true" />
                Galeria Antes e Depois ({galleryItems.length})
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "reviews"}
                onClick={() => setActiveTab("reviews")}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "reviews"
                    ? "bg-[#F5B800] text-zinc-950"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
                }`}
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                Avaliações ({reviews.length})
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "training"}
                onClick={() => setActiveTab("training")}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "training"
                    ? "bg-[#F5B800] text-zinc-950"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
                }`}
              >
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                Treinamentos ({trainingEnrollments.length})
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "pricing"}
                onClick={() => setActiveTab("pricing")}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "pricing"
                    ? "bg-[#F5B800] text-zinc-950"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
                }`}
              >
                <DollarSign className="h-4 w-4" aria-hidden="true" />
                Valores dos Serviços
              </button>
            </div>

            {isLoadingData ? (
              <div className="rounded-2xl border border-zinc-800 bg-[#101014] p-10 text-center text-sm text-zinc-400">
                Carregando registros do estúdio...
              </div>
            ) : (
              <>
                {/* TAB 1: ALL VEHICLES STAGE EDITOR */}
                {activeTab === "vehicles" && (
                  <section
                    role="tabpanel"
                    aria-label="Etapas dos Carros"
                    className="space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-md">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500"
                          aria-hidden="true"
                        />
                        <label htmlFor="admin-vehicle-search" className="sr-only">
                          Buscar veículo por placa, protocolo, cliente ou modelo
                        </label>
                        <input
                          id="admin-vehicle-search"
                          type="search"
                          value={vehicleSearch}
                          onChange={(e) => setVehicleSearch(e.target.value)}
                          placeholder="Buscar por placa, protocolo, cliente ou modelo..."
                          className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#101014] pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                        />
                      </div>

                      <div
                        role="group"
                        aria-label="Filtrar veículos por status"
                        className="flex flex-wrap gap-1.5"
                      >
                        {VEHICLE_STATUS_FILTERS.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setVehicleStatusFilter(st)}
                            aria-pressed={vehicleStatusFilter === st}
                            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              vehicleStatusFilter === st
                                ? "bg-[#F5B800] text-zinc-950 font-semibold"
                                : "border border-zinc-800 bg-[#101014] text-zinc-300 hover:border-zinc-700"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    {vehicleActionError && (
                      <p role="alert" className="text-xs text-rose-400">
                        {vehicleActionError}
                      </p>
                    )}

                    {filteredVehicles.length === 0 ? (
                      <div className="rounded-xl border border-zinc-800 bg-[#101014] p-8 text-center">
                        <p className="text-sm font-medium text-zinc-200">
                          Nenhum veículo encontrado para este filtro.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {filteredVehicles.map((record) => {
                          const isActive =
                            record.status === "Agendado" ||
                            record.status === "Em Execução";
                          const isUpdating = updatingVehicleId === record.id;
                          const isConfirmingCancel =
                            confirmCancelId === record.id;

                          return (
                            <article
                              key={record.id}
                              data-testid={`admin-vehicle-card-${record.protocol}`}
                              className="rounded-xl border border-zinc-800 bg-[#101014] p-4 sm:p-5"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                                    <span className="font-mono font-semibold text-[#F5B800] tabular-nums">
                                      {record.protocol}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono uppercase tabular-nums text-zinc-200">
                                      {record.plate}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      {record.date} às {record.timeSlot}
                                    </span>
                                  </div>

                                  <h2 className="mt-1.5 font-display text-lg font-semibold text-zinc-100">
                                    {record.serviceName} — {record.vehicleModel}
                                  </h2>

                                  <p className="mt-0.5 text-xs text-zinc-400">
                                    Cliente: {record.clientName} ·{" "}
                                    <a
                                      href={`tel:${record.phone.replace(/\D/g, "")}`}
                                      className="text-zinc-300 hover:text-[#F5B800] font-mono tabular-nums"
                                    >
                                      {record.phone}
                                    </a>{" "}
                                    ·{" "}
                                    <span className="font-mono tabular-nums text-zinc-300">
                                      {record.estimatedPriceLabel}
                                    </span>
                                  </p>
                                </div>

                                <VehicleStatusBadge status={record.status} />
                              </div>

                              {record.notes && (
                                <p className="mt-3 text-xs text-zinc-400 border-t border-zinc-800/80 pt-2.5">
                                  Obs.: {record.notes}
                                </p>
                              )}

                              {record.status !== "Cancelado" && (
                                <>
                                  <div className="mt-4 pt-3 border-t border-zinc-800/80">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                      {SERVICE_STAGES.map((stage, idx) => {
                                        const done = idx <= record.stageIndex;
                                        const isCurrent =
                                          idx === record.stageIndex;
                                        return (
                                          <button
                                            key={stage}
                                            type="button"
                                            disabled={isUpdating}
                                            aria-pressed={isCurrent}
                                            aria-label={`Definir etapa ${idx + 1}. ${stage} (${record.protocol})`}
                                            onClick={() => {
                                              handleVehicleMutation(record.id, {
                                                stageIndex: idx,
                                              });
                                              setPhotoStageByVehicle((prev) => ({
                                                ...prev,
                                                [record.id]: idx,
                                              }));
                                            }}
                                            className="space-y-1.5 text-left rounded-md p-2 border border-zinc-800/80 bg-[#09090B] hover:border-[#F5B800]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800] transition-colors cursor-pointer disabled:opacity-60"
                                          >
                                            <div
                                              className={`h-1.5 rounded-full ${
                                                done
                                                  ? "bg-[#F5B800]"
                                                  : "bg-zinc-800"
                                              }`}
                                            />
                                            <p
                                              className={`text-[11px] leading-tight ${
                                                done
                                                  ? "text-zinc-200 font-medium"
                                                  : "text-zinc-500"
                                              }`}
                                            >
                                              {idx + 1}. {stage}
                                            </p>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Per-Vehicle Stage Image Attachments & Direct WhatsApp Dispatch */}
                                  {(() => {
                                    const targetStage =
                                      photoStageByVehicle[record.id] ??
                                      record.stageIndex;
                                    const allStageGroups = SERVICE_STAGES.map(
                                      (stageName, idx) => ({
                                        stageIndex: idx,
                                        stageName,
                                        photos:
                                          record.stagePhotos?.[String(idx)] ??
                                          [],
                                      })
                                    ).filter((g) => g.photos.length > 0);
                                    const waState =
                                      whatsappResultByVehicle[record.id];
                                    const safeWaUrl =
                                      waState?.whatsappUrl &&
                                      waState.whatsappUrl.startsWith(
                                        "https://wa.me/"
                                      )
                                        ? waState.whatsappUrl
                                        : null;

                                    return (
                                      <div
                                        data-testid={`admin-stage-media-${record.protocol}`}
                                        className="mt-4 rounded-xl border border-zinc-800/90 bg-[#0B0B0E] p-3.5 sm:p-4 space-y-3"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <p className="text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5">
                                            <Camera
                                              className="h-3.5 w-3.5 text-[#F5B800]"
                                              aria-hidden="true"
                                            />
                                            Fotos das Etapas &amp; WhatsApp do Titular
                                          </p>
                                          <span className="text-[11px] text-zinc-400">
                                            Marca d&apos;água Excllusive aplicada automaticamente
                                          </span>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                                          <div className="sm:col-span-4">
                                            <label
                                              htmlFor={`photo-stage-select-${record.id}`}
                                              className="block text-[11px] text-zinc-400 mb-1"
                                            >
                                              Etapa da foto
                                            </label>
                                            <select
                                              id={`photo-stage-select-${record.id}`}
                                              value={targetStage}
                                              onChange={(e) =>
                                                setPhotoStageByVehicle(
                                                  (prev) => ({
                                                    ...prev,
                                                    [record.id]: Number(
                                                      e.target.value
                                                    ),
                                                  })
                                                )
                                              }
                                              className="w-full min-h-[40px] rounded-lg border border-zinc-700 bg-[#09090B] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                                            >
                                              {SERVICE_STAGES.map(
                                                (st, idx) => (
                                                  <option key={st} value={idx}>
                                                    {idx + 1}. {st}
                                                  </option>
                                                )
                                              )}
                                            </select>
                                          </div>

                                          <div className="sm:col-span-4">
                                            <label
                                              htmlFor={`photo-caption-${record.id}`}
                                              className="block text-[11px] text-zinc-400 mb-1"
                                            >
                                              Legenda (opcional)
                                            </label>
                                            <input
                                              id={`photo-caption-${record.id}`}
                                              type="text"
                                              maxLength={140}
                                              value={
                                                photoCaptionByVehicle[
                                                  record.id
                                                ] ?? ""
                                              }
                                              onChange={(e) =>
                                                setPhotoCaptionByVehicle(
                                                  (prev) => ({
                                                    ...prev,
                                                    [record.id]: e.target.value,
                                                  })
                                                )
                                              }
                                              placeholder="Ex: Capô descontaminado e inspecionado"
                                              className="w-full min-h-[40px] rounded-lg border border-zinc-700 bg-[#09090B] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                                            />
                                          </div>

                                          <div className="sm:col-span-4">
                                            <label
                                              htmlFor={`stage-photo-input-${record.protocol}`}
                                              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#F5B800]/60 bg-[#1B180B]/70 px-3 py-1.5 text-xs font-semibold text-[#F5B800] hover:bg-[#F5B800] hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
                                            >
                                              <Upload
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                              />
                                              {uploadingPhotoForId === record.id
                                                ? "Processando..."
                                                : "Anexar Imagem na Etapa"}
                                            </label>
                                            <input
                                              id={`stage-photo-input-${record.protocol}`}
                                              type="file"
                                              accept="image/jpeg,image/png,image/webp"
                                              disabled={
                                                uploadingPhotoForId ===
                                                record.id
                                              }
                                              onChange={(e) =>
                                                handleStagePhotoFileSelect(
                                                  record,
                                                  targetStage,
                                                  e
                                                )
                                              }
                                              className="sr-only"
                                            />
                                          </div>
                                        </div>

                                        {allStageGroups.length > 0 && (
                                          <div className="space-y-2.5 pt-1">
                                            {allStageGroups.map((group) => (
                                              <div
                                                key={group.stageIndex}
                                                className="space-y-1.5"
                                              >
                                                <p className="text-[11px] font-medium text-[#F5B800]">
                                                  Etapa {group.stageIndex + 1} ·{" "}
                                                  {group.stageName}
                                                </p>
                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                                  {group.photos.map((photo) => (
                                                    <div
                                                      key={photo.id}
                                                      className="rounded-lg border border-zinc-800 bg-[#09090B] overflow-hidden"
                                                    >
                                                      <div className="relative aspect-[16/10] bg-black">
                                                        <img
                                                          src={photo.imageUrl}
                                                          alt={`Etapa ${group.stageIndex + 1} — ${record.plate}`}
                                                          className="h-full w-full object-cover"
                                                        />
                                                        <button
                                                          type="button"
                                                          disabled={
                                                            deletingPhotoId ===
                                                            photo.id
                                                          }
                                                          onClick={() =>
                                                            handleStagePhotoDelete(
                                                              record.id,
                                                              photo.id
                                                            )
                                                          }
                                                          aria-label={`Remover foto da etapa ${group.stageIndex + 1} (${record.protocol})`}
                                                          className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded bg-black/80 text-zinc-300 hover:text-rose-400 cursor-pointer disabled:opacity-50"
                                                        >
                                                          <Trash2
                                                            className="h-3.5 w-3.5"
                                                            aria-hidden="true"
                                                          />
                                                        </button>
                                                      </div>
                                                      {(photo.caption ||
                                                        photo.whatsappNotifiedAt) && (
                                                        <div className="px-2 py-1.5 text-[10px] text-zinc-400 space-y-0.5">
                                                          {photo.caption && (
                                                            <p className="text-zinc-300 truncate">
                                                              {photo.caption}
                                                            </p>
                                                          )}
                                                          {photo.whatsappNotifiedAt && (
                                                            <p className="text-emerald-400">
                                                              Notificado no
                                                              WhatsApp
                                                            </p>
                                                          )}
                                                        </div>
                                                      )}
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        )}

                                        <div className="space-y-3 pt-2 border-t border-zinc-800/80">
                                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                                            <button
                                              type="button"
                                              disabled={
                                                sendingWhatsAppForId === record.id
                                              }
                                              onClick={() =>
                                                handleStageWhatsAppDispatch(
                                                  record,
                                                  targetStage
                                                )
                                              }
                                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer disabled:opacity-60"
                                            >
                                              <Send
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                              />
                                              {sendingWhatsAppForId === record.id
                                                ? "Preparando envio..."
                                                : `Enviar Etapa ${targetStage + 1} no WhatsApp (${record.phone})`}
                                            </button>

                                            {safeWaUrl && (
                                              <a
                                                href={safeWaUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                data-testid={`whatsapp-link-${record.protocol}`}
                                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-[#34E173] transition-colors whitespace-nowrap"
                                              >
                                                <ExternalLink
                                                  className="h-3.5 w-3.5"
                                                  aria-hidden="true"
                                                />
                                                {waState?.deliveryMode ===
                                                "cloud_api"
                                                  ? `Enviado via API · Abrir WhatsApp de ${record.clientName}`
                                                  : `Abrir WhatsApp de ${record.clientName}`}
                                              </a>
                                            )}
                                          </div>

                                          {waState && (
                                            <div
                                              data-testid={`whatsapp-dispatch-panel-${record.protocol}`}
                                              className="rounded-xl border border-emerald-500/30 bg-[#09090B] p-3 space-y-2.5"
                                            >
                                              {waState.statusFeedback && (
                                                <p
                                                  role="status"
                                                  className="text-xs font-medium text-emerald-300"
                                                >
                                                  {waState.statusFeedback}
                                                </p>
                                              )}

                                              {waState.stagePhotoUrls.length > 0 && (
                                                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                                  <img
                                                    src={waState.stagePhotoUrls[0]}
                                                    alt={`Foto pronta para envio direto — ${record.plate}`}
                                                    className="h-16 w-24 rounded-md border border-zinc-800 object-cover shrink-0 bg-black"
                                                  />
                                                  <div className="flex flex-wrap items-center gap-2">
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        handleDirectSharePhoto(
                                                          record,
                                                          waState.stagePhotoUrls[0],
                                                          waState.message || "",
                                                          waState.stageIndex
                                                        )
                                                      }
                                                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F5B800] px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-[#FACC15] transition-colors cursor-pointer"
                                                    >
                                                      <Share2
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                      />
                                                      Enviar Foto + Texto Direto
                                                    </button>

                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        handleCopyStageImage(
                                                          record.id,
                                                          waState.stagePhotoUrls[0]
                                                        )
                                                      }
                                                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
                                                    >
                                                      <Copy
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                      />
                                                      Copiar Foto
                                                    </button>

                                                    <a
                                                      href={waState.stagePhotoUrls[0]}
                                                      download={`excllusive-${record.plate.toLowerCase()}-etapa-${waState.stageIndex + 1}.jpg`}
                                                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-600 hover:text-white transition-colors"
                                                    >
                                                      <Download
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                      />
                                                      Baixar
                                                    </a>
                                                  </div>
                                                </div>
                                              )}

                                              {waState.message && (
                                                <pre
                                                  data-testid={`whatsapp-message-preview-${record.protocol}`}
                                                  className="whitespace-pre-wrap rounded-lg border border-zinc-800/80 bg-[#101014] p-2.5 text-[11px] leading-relaxed text-zinc-300 font-sans"
                                                >
                                                  {waState.message}
                                                </pre>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </>
                              )}

                              <div className="mt-4 pt-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <label
                                    htmlFor={`admin-vehicle-status-${record.id}`}
                                    className="text-xs font-medium text-zinc-400"
                                  >
                                    Status:
                                  </label>
                                  <select
                                    id={`admin-vehicle-status-${record.id}`}
                                    disabled={isUpdating}
                                    value={record.status}
                                    onChange={(e) =>
                                      handleVehicleMutation(record.id, {
                                        status: e.target
                                          .value as AppointmentStatus,
                                      })
                                    }
                                    className="min-h-[38px] rounded-md border border-zinc-700 bg-[#09090B] px-2.5 py-1 text-xs text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                                  >
                                    {EDITABLE_STATUSES.map((st) => (
                                      <option key={st} value={st}>
                                        {st}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                {isActive && (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={isUpdating}
                                      onClick={() =>
                                        handleVehicleMutation(record.id, {
                                          action: "advance",
                                        })
                                      }
                                      className="min-h-[38px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer disabled:opacity-60"
                                    >
                                      Avançar etapa ({record.protocol})
                                    </button>

                                    {!isConfirmingCancel ? (
                                      <button
                                        type="button"
                                        disabled={isUpdating}
                                        onClick={() =>
                                          setConfirmCancelId(record.id)
                                        }
                                        className="min-h-[38px] rounded-lg border border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:border-rose-500/60 hover:text-rose-300 transition-colors cursor-pointer disabled:opacity-60"
                                      >
                                        Cancelar ({record.protocol})
                                      </button>
                                    ) : (
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          disabled={isUpdating}
                                          onClick={async () => {
                                            await handleVehicleMutation(
                                              record.id,
                                              { action: "cancel" }
                                            );
                                            setConfirmCancelId(null);
                                          }}
                                          className="min-h-[38px] rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 transition-colors cursor-pointer disabled:opacity-60"
                                        >
                                          Confirmar cancelamento
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setConfirmCancelId(null)
                                          }
                                          className="min-h-[38px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                                        >
                                          Voltar
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}

                {/* TAB 2: BEFORE & AFTER GALLERY BY SERVICE SECTOR */}
                {activeTab === "gallery" && (
                  <AdminGalleryTab
                    items={galleryItems}
                    onCreateItem={onAdminCreateGalleryItem}
                    onDeleteItem={onAdminDeleteGalleryItem}
                  />
                )}

                {/* TAB 3: CUSTOMER REVIEWS MODERATION */}
                {activeTab === "reviews" && (
                  <AdminReviewsTab
                    reviews={reviews}
                    onDeleteReview={onAdminDeleteReview}
                  />
                )}

                {/* TAB 4: TRAINING REQUESTS ("SEJA EXCLLUSIVO") */}
                {activeTab === "training" && (
                  <section
                    role="tabpanel"
                    aria-label="Solicitações de Treinamento"
                    className="space-y-5"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-md">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500"
                          aria-hidden="true"
                        />
                        <label
                          htmlFor="admin-training-search"
                          className="sr-only"
                        >
                          Buscar solicitante por nome, telefone ou protocolo
                        </label>
                        <input
                          id="admin-training-search"
                          type="search"
                          value={trainingSearch}
                          onChange={(e) => setTrainingSearch(e.target.value)}
                          placeholder="Buscar aluno por nome, telefone ou protocolo..."
                          className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#101014] pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div
                          role="group"
                          aria-label="Filtrar por modalidade"
                          className="flex gap-1 rounded-lg border border-zinc-800 bg-[#101014] p-1"
                        >
                          {(
                            [
                              { id: "todas", label: "Todas" },
                              { id: "individual", label: "Individual" },
                              { id: "turma", label: "Em Turmas" },
                            ] as const
                          ).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setModalityFilter(item.id)}
                              aria-pressed={modalityFilter === item.id}
                              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                modalityFilter === item.id
                                  ? "bg-[#F5B800] text-zinc-950 font-semibold"
                                  : "text-zinc-300 hover:text-zinc-50"
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>

                        <select
                          aria-label="Filtrar por status do contato"
                          value={leadStatusFilter}
                          onChange={(e) =>
                            setLeadStatusFilter(
                              e.target.value as TrainingLeadStatus | "Todos"
                            )
                          }
                          className="min-h-[42px] rounded-lg border border-zinc-700 bg-[#101014] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                        >
                          <option value="Todos">Todos os status</option>
                          {TRAINING_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {trainingActionError && (
                      <p role="alert" className="text-xs text-rose-400">
                        {trainingActionError}
                      </p>
                    )}

                    {filteredTrainingLeads.length === 0 ? (
                      <div className="rounded-xl border border-zinc-800 bg-[#101014] p-8 text-center">
                        <Users
                          className="mx-auto h-6 w-6 text-zinc-500"
                          aria-hidden="true"
                        />
                        <p className="mt-2 text-sm font-medium text-zinc-200">
                          Nenhuma solicitação encontrada para este filtro.
                        </p>
                        <p className="mt-1 text-xs text-zinc-400">
                          Todas as novas inscrições enviadas na seção Seja
                          Excllusivo aparecem aqui automaticamente.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredTrainingLeads.map((lead) => (
                          <article
                            key={lead.id}
                            data-testid={`training-lead-${lead.protocol}`}
                            className="rounded-xl border border-zinc-800 bg-[#101014] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                                <span className="font-mono font-semibold text-[#F5B800] tabular-nums">
                                  {lead.protocol}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-zinc-200">
                                  {lead.modality === "individual"
                                    ? "Treinamento Individual"
                                    : "Treinamento em Turmas"}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                  <Calendar
                                    className="h-3 w-3 text-zinc-500"
                                    aria-hidden="true"
                                  />
                                  {formatDatePtBr(lead.createdAt)}
                                </span>
                              </div>

                              <h2 className="font-display text-lg font-semibold text-zinc-100">
                                {lead.studentName}
                              </h2>

                              <p className="text-xs text-zinc-300">
                                {FOCUS_LABELS[lead.focus]} ·{" "}
                                <span className="text-zinc-400">
                                  {lead.experienceLevel}
                                </span>
                              </p>

                              <p className="text-xs">
                                <a
                                  href={`tel:${lead.phone.replace(/\D/g, "")}`}
                                  className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#F5B800] hover:underline"
                                >
                                  <Phone
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  {lead.phone}
                                </a>
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <label
                                htmlFor={`training-status-${lead.id}`}
                                className="text-xs font-medium text-zinc-400"
                              >
                                Situação:
                              </label>
                              <select
                                id={`training-status-${lead.id}`}
                                disabled={updatingLeadId === lead.id}
                                value={lead.status}
                                onChange={(e) =>
                                  handleTrainingStatusChange(
                                    lead.id,
                                    e.target.value as TrainingLeadStatus
                                  )
                                }
                                className="min-h-[40px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                              >
                                {TRAINING_STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* TAB: POST-CARE MAINTENANCE CALENDAR */}
                {activeTab === "calendar" && (
                  <AdminMaintenanceCalendarTab
                    appointments={appointments}
                    onUpdateMaintenance={onAdminUpdateMaintenance}
                    onSendMaintenanceWhatsApp={onAdminSendMaintenanceWhatsApp}
                  />
                )}

                {/* TAB 3: AUTOMATIC SERVICE PRICING EDITOR */}
                {activeTab === "pricing" && (
                  <section
                    role="tabpanel"
                    aria-label="Valores dos Serviços"
                    className="space-y-6"
                  >
                    {/* Bulk Percentage Auto-Adjustment Bar */}
                    <div className="rounded-2xl border border-zinc-800 bg-[#101014] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-lg font-bold text-zinc-50 flex items-center gap-2">
                          <Percent
                            className="h-4 w-4 text-[#F5B800]"
                            aria-hidden="true"
                          />
                          Reajuste Automático em Massa
                        </h2>
                        <p className="mt-1 text-xs text-zinc-400">
                          Aplique um ajuste percentual automático em toda a
                          tabela (arredondado para múltiplos de R$ 10) ou edite
                          cada serviço manualmente abaixo antes de salvar.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {[-10, -5, 5, 10, 15].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => handleApplyPercent(pct)}
                            className="min-h-[38px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-1.5 font-mono text-xs font-semibold tabular-nums text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
                          >
                            {pct > 0 ? `+${pct}%` : `${pct}%`}
                          </button>
                        ))}

                        <div className="flex items-center gap-1.5">
                          <label
                            htmlFor="custom-percent-input"
                            className="sr-only"
                          >
                            Percentual personalizado
                          </label>
                          <input
                            id="custom-percent-input"
                            type="number"
                            value={customPercent}
                            onChange={(e) => setCustomPercent(e.target.value)}
                            className="w-20 min-h-[38px] rounded-lg border border-zinc-700 bg-[#09090B] px-2.5 py-1.5 font-mono text-xs tabular-nums text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleApplyPercent(Number(customPercent))
                            }
                            className="min-h-[38px] rounded-lg border border-[#F5B800]/50 bg-[#1B180B] px-3 py-1.5 text-xs font-semibold text-[#F5B800] hover:bg-[#F5B800] hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Aplicar %
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Per-Service Pricing Cards */}
                    <div className="space-y-4">
                      {SERVICES_CATALOG.map((service) => {
                        const servicePrices = draftPricing[service.id];
                        return (
                          <div
                            key={service.id}
                            data-testid={`pricing-editor-${service.id}`}
                            className="rounded-xl border border-zinc-800 bg-[#101014] p-5"
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-800/80 pb-3">
                              <div>
                                <span className="font-mono text-xs text-[#F5B800] tabular-nums">
                                  Serviço {service.code}
                                </span>
                                <h3 className="font-display text-lg font-bold text-zinc-50">
                                  {service.name}
                                </h3>
                              </div>
                              <p className="text-xs text-zinc-400">
                                Prazo padrão: {service.durationLabel}
                              </p>
                            </div>

                            <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-5">
                              {(
                                [
                                  {
                                    size: "hatch_sedan" as VehicleSize,
                                    title: "Hatch / Sedan",
                                  },
                                  {
                                    size: "suv_picape" as VehicleSize,
                                    title: "SUV / Picape",
                                  },
                                ] as const
                              ).map(({ size, title }) => {
                                const entry = servicePrices[size];
                                return (
                                  <div
                                    key={size}
                                    className="rounded-xl border border-zinc-800 bg-[#09090B] p-4 space-y-3"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-semibold text-zinc-200">
                                        {title}
                                      </span>
                                      <span className="font-mono text-xs font-bold text-[#F5B800] tabular-nums">
                                        {entry.label}
                                      </span>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                      <div>
                                        <label
                                          htmlFor={`price-mode-${service.id}-${size}`}
                                          className="block text-[11px] text-zinc-400 mb-1"
                                        >
                                          Formato
                                        </label>
                                        <select
                                          id={`price-mode-${service.id}-${size}`}
                                          value={entry.mode}
                                          onChange={(e) =>
                                            updateDraftPriceField(
                                              service.id,
                                              size,
                                              "mode",
                                              e.target.value as PriceDisplayMode
                                            )
                                          }
                                          className="w-full min-h-[40px] rounded-lg border border-zinc-700 bg-[#101014] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                                        >
                                          {(
                                            Object.keys(
                                              PRICE_MODE_LABELS
                                            ) as PriceDisplayMode[]
                                          ).map((m) => (
                                            <option key={m} value={m}>
                                              {PRICE_MODE_LABELS[m]}
                                            </option>
                                          ))}
                                        </select>
                                      </div>

                                      <div>
                                        <label
                                          htmlFor={`price-min-${service.id}-${size}`}
                                          className="block text-[11px] text-zinc-400 mb-1"
                                        >
                                          {entry.mode === "fixed"
                                            ? "Valor (R$)"
                                            : "Mínimo (R$)"}
                                        </label>
                                        <input
                                          id={`price-min-${service.id}-${size}`}
                                          type="number"
                                          min={10}
                                          max={100000}
                                          value={entry.min}
                                          onChange={(e) =>
                                            updateDraftPriceField(
                                              service.id,
                                              size,
                                              "min",
                                              Number(e.target.value)
                                            )
                                          }
                                          className="w-full min-h-[40px] rounded-lg border border-zinc-700 bg-[#101014] px-2.5 py-1.5 font-mono text-xs tabular-nums text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                                        />
                                      </div>

                                      <div>
                                        <label
                                          htmlFor={`price-max-${service.id}-${size}`}
                                          className="block text-[11px] text-zinc-400 mb-1"
                                        >
                                          Máximo (R$)
                                        </label>
                                        <input
                                          id={`price-max-${service.id}-${size}`}
                                          type="number"
                                          min={entry.min}
                                          max={100000}
                                          disabled={entry.mode !== "range"}
                                          value={
                                            entry.mode === "fixed"
                                              ? entry.min
                                              : entry.max
                                          }
                                          onChange={(e) =>
                                            updateDraftPriceField(
                                              service.id,
                                              size,
                                              "max",
                                              Number(e.target.value)
                                            )
                                          }
                                          className="w-full min-h-[40px] rounded-lg border border-zinc-700 bg-[#101014] px-2.5 py-1.5 font-mono text-xs tabular-nums text-zinc-100 disabled:opacity-45 focus:border-[#F5B800] focus:outline-none"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {pricingFeedback && (
                      <div
                        role={
                          pricingFeedback.type === "error" ? "alert" : "status"
                        }
                        className={`rounded-xl border p-4 text-xs font-medium ${
                          pricingFeedback.type === "error"
                            ? "border-rose-500/40 bg-rose-950/30 text-rose-200"
                            : "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
                        }`}
                      >
                        {pricingFeedback.text}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#101014] p-4">
                      <button
                        type="button"
                        onClick={() => {
                          setDraftPricing(
                            cloneServicePricingMap(DEFAULT_SERVICE_PRICING)
                          );
                          setPricingFeedback(null);
                        }}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300 hover:border-zinc-500 hover:text-zinc-100 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Restaurar Valores Padrão
                      </button>

                      <button
                        type="button"
                        disabled={isSavingPricing}
                        onClick={handleSavePricing}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#F5B800] px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-[#FACC15] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        <Save className="h-4 w-4" aria-hidden="true" />
                        {isSavingPricing
                          ? "Salvando tabela..."
                          : "Salvar Valores no Site"}
                      </button>
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
