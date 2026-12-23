/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import {
  AppointmentRecord,
  AppointmentStatus,
  BeforeAfterItem,
  DEFAULT_SERVICE_PRICING,
  INITIAL_BEFORE_AFTER,
  INITIAL_REVIEWS,
  ServiceId,
  ServicePricingMap,
  ServiceReviewRecord,
  TrainingEnrollmentRecord,
  TrainingLeadStatus,
  VehicleSize,
} from "./data/studioData";
import { BookingFormInput, OccupiedSlotsByDate } from "./utils/booking";
import { TrainingFormInput } from "./utils/training";
import { ReviewFormInput } from "./utils/reviews";
import { Navbar } from "./components/Navbar";
import {
  MobileQuickShortcuts,
  QuickShortcutItem,
} from "./components/MobileQuickShortcuts";
import { HeroSection } from "./components/HeroSection";
import { ServicesSection } from "./components/ServicesSection";
import { StudioAuthoritySection } from "./components/StudioAuthoritySection";
import { BeforeAfterGallerySection } from "./components/BeforeAfterGallerySection";
import { TrainingSection } from "./components/TrainingSection";
import { BookingAndHistorySection } from "./components/BookingAndHistorySection";
import { ReviewsSection } from "./components/ReviewsSection";
import { FaqSection } from "./components/FaqSection";
import { ContactFooterSection } from "./components/ContactFooterSection";
import { ConciergeChatWidget } from "./components/ConciergeChatWidget";
import type { WhatsAppDispatchResult } from "./components/AdminDashboard";
import { CreateBeforeAfterPayload } from "./components/AdminGalleryTab";

const AdminDashboard = lazy(() =>
  import("./components/AdminDashboard").then((mod) => ({
    default: mod.AdminDashboard,
  }))
);
import type {
  MaintenanceUpdatePayload,
  MaintenanceWhatsAppPayload,
  MaintenanceWhatsAppResult,
} from "./components/AdminMaintenanceCalendarTab";

export interface AdminConfigState {
  configured: boolean;
  source: "env" | "claimed" | "unclaimed";
}

export interface StageUpdatePayload {
  action?: "advance" | "cancel";
  stageIndex?: number;
  status?: AppointmentStatus;
}

export default function App() {
  const [servicePricing, setServicePricing] = useState<ServicePricingMap>(
    DEFAULT_SERVICE_PRICING
  );
  const [preselectedServiceId, setPreselectedServiceId] =
    useState<ServiceId>("ppf");
  const [preselectedVehicleSize, setPreselectedVehicleSize] =
    useState<VehicleSize>("hatch_sedan");

  // Customer-isolated tracking (only shows the customer's own queried/booked car)
  const [trackedAppointment, setTrackedAppointment] =
    useState<AppointmentRecord | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [isTracking, setIsTracking] = useState(false);

  // Admin workspace state (Bearer token kept exclusively in React memory)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminConfig, setAdminConfig] = useState<AdminConfigState>({
    configured: false,
    source: "unclaimed",
  });
  const [adminWorkspaceOpen, setAdminWorkspaceOpen] = useState(false);
  const [adminAppointments, setAdminAppointments] = useState<
    AppointmentRecord[]
  >([]);
  const [adminTrainingLeads, setAdminTrainingLeads] = useState<
    TrainingEnrollmentRecord[]
  >([]);
  const [isLoadingAdminData, setIsLoadingAdminData] = useState(false);

  const [galleryItems, setGalleryItems] = useState<BeforeAfterItem[]>(
    INITIAL_BEFORE_AFTER
  );
  const [reviews, setReviews] =
    useState<ServiceReviewRecord[]>(INITIAL_REVIEWS);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialPrompt, setChatInitialPrompt] = useState<string | null>(
    null
  );
  const [mobileBookingMode, setMobileBookingMode] = useState<"book" | "track">(
    "book"
  );
  const [occupiedByDate, setOccupiedByDate] = useState<OccupiedSlotsByDate>({});

  useEffect(() => {
    let active = true;

    async function loadPublicStudioData() {
      try {
        const [
          pricingRes,
          adminStatusRes,
          galleryRes,
          reviewsRes,
          availabilityRes,
        ] = await Promise.all([
          fetch("/api/services/pricing"),
          fetch("/api/admin/status"),
          fetch("/api/gallery"),
          fetch("/api/reviews"),
          fetch("/api/appointments/availability"),
        ]);

        if (active && pricingRes.ok) {
          const data = (await pricingRes.json()) as {
            pricing?: ServicePricingMap;
          };
          if (data.pricing) {
            setServicePricing(data.pricing);
          }
        }

        if (active && adminStatusRes.ok) {
          const statusData = (await adminStatusRes.json()) as {
            configured?: boolean;
            source?: "env" | "claimed" | "unclaimed";
          };
          setAdminConfig({
            configured: Boolean(statusData.configured),
            source: statusData.source ?? "unclaimed",
          });
        }

        if (active && galleryRes.ok) {
          const galleryData = (await galleryRes.json()) as {
            items?: BeforeAfterItem[];
          };
          if (Array.isArray(galleryData.items)) {
            setGalleryItems(galleryData.items);
          }
        }

        if (active && reviewsRes.ok) {
          const reviewsData = (await reviewsRes.json()) as {
            reviews?: ServiceReviewRecord[];
          };
          if (Array.isArray(reviewsData.reviews)) {
            setReviews(reviewsData.reviews);
          }
        }

        if (active && availabilityRes.ok) {
          const availData = (await availabilityRes.json()) as {
            occupiedByDate?: OccupiedSlotsByDate;
          };
          if (availData.occupiedByDate) {
            setOccupiedByDate(availData.occupiedByDate);
          }
        }
      } catch {
        // Keep default catalog prices if backend is temporarily unreachable
      }
    }

    loadPublicStudioData();

    function syncHashTab() {
      if (window.location.hash === "#historico") {
        setMobileBookingMode("track");
      } else if (window.location.hash === "#agendamento") {
        setMobileBookingMode("book");
      }
    }
    syncHashTab();
    window.addEventListener("hashchange", syncHashTab);

    return () => {
      active = false;
      window.removeEventListener("hashchange", syncHashTab);
    };
  }, []);

  async function fetchAdminWorkspaceData(token: string) {
    setIsLoadingAdminData(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [apptsRes, trainingRes, pricingRes, galleryRes, reviewsRes] =
        await Promise.all([
          fetch("/api/appointments", { headers }),
          fetch("/api/training", { headers }),
          fetch("/api/services/pricing"),
          fetch("/api/gallery"),
          fetch("/api/reviews"),
        ]);

      if (apptsRes.status === 401 || trainingRes.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return;
      }

      if (apptsRes.ok) {
        const data = (await apptsRes.json()) as {
          appointments?: AppointmentRecord[];
        };
        if (Array.isArray(data.appointments)) {
          setAdminAppointments(data.appointments);
        }
      }

      if (trainingRes.ok) {
        const data = (await trainingRes.json()) as {
          enrollments?: TrainingEnrollmentRecord[];
        };
        if (Array.isArray(data.enrollments)) {
          setAdminTrainingLeads(data.enrollments);
        }
      }

      if (pricingRes.ok) {
        const data = (await pricingRes.json()) as {
          pricing?: ServicePricingMap;
        };
        if (data.pricing) {
          setServicePricing(data.pricing);
        }
      }

      if (galleryRes.ok) {
        const data = (await galleryRes.json()) as {
          items?: BeforeAfterItem[];
        };
        if (Array.isArray(data.items)) {
          setGalleryItems(data.items);
        }
      }

      if (reviewsRes.ok) {
        const data = (await reviewsRes.json()) as {
          reviews?: ServiceReviewRecord[];
        };
        if (Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        }
      }
    } catch {
      // Transient fetch failure
    } finally {
      setIsLoadingAdminData(false);
    }
  }

  function scrollToSectionId(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }

  function scrollToBooking() {
    setMobileBookingMode("book");
    scrollToSectionId("agendamento");
  }

  function scrollToTracking() {
    setMobileBookingMode("track");
    scrollToSectionId("historico");
  }

  function scrollToServices() {
    scrollToSectionId("servicos");
  }

  function handleMobileShortcut(item: QuickShortcutItem) {
    if (item.bookingTab) {
      setMobileBookingMode(item.bookingTab);
    }
    scrollToSectionId(item.id);
  }

  function handleSelectServiceForBooking(
    serviceId: ServiceId,
    vehicleSize: VehicleSize
  ) {
    setPreselectedServiceId(serviceId);
    setPreselectedVehicleSize(vehicleSize);
    scrollToBooking();
  }

  async function handleCreateAppointment(
    input: BookingFormInput
  ): Promise<{
    ok: boolean;
    appointment?: AppointmentRecord;
    error?: string;
    suggestedDate?: string;
    suggestedTimeSlot?: string;
  }> {
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await response.json()) as {
        appointment?: AppointmentRecord;
        occupiedByDate?: OccupiedSlotsByDate;
        suggestedDate?: string;
        suggestedTimeSlot?: string;
        error?: string;
      };
      if (data.occupiedByDate) {
        setOccupiedByDate(data.occupiedByDate);
      }
      if (!response.ok || !data.appointment) {
        return {
          ok: false,
          error:
            data.error || "Não foi possível confirmar o agendamento agora.",
          suggestedDate: data.suggestedDate,
          suggestedTimeSlot: data.suggestedTimeSlot,
        };
      }
      // Show only the customer's newly booked vehicle in their tracker
      setTrackedAppointment(data.appointment);
      setTrackError(null);
      if (adminToken) {
        setAdminAppointments((prev) => [data.appointment!, ...prev]);
      }
      return { ok: true, appointment: data.appointment };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao registrar agendamento. Tente novamente.",
      };
    }
  }

  async function handleTrackAppointment(plate: string, protocol: string) {
    setIsTracking(true);
    setTrackError(null);
    try {
      const params = new URLSearchParams({ plate, protocol });
      const response = await fetch(
        `/api/appointments/track?${params.toString()}`
      );
      const data = (await response.json()) as {
        appointment?: AppointmentRecord;
        error?: string;
      };
      if (!response.ok || !data.appointment) {
        setTrackedAppointment(null);
        setTrackError(
          data.error ||
            "Nenhum atendimento encontrado com essa placa e protocolo."
        );
        return;
      }
      setTrackedAppointment(data.appointment);
    } catch {
      setTrackError("Erro de conexão ao consultar seu veículo. Tente novamente.");
    } finally {
      setIsTracking(false);
    }
  }

  async function handleSubmitTraining(input: TrainingFormInput): Promise<{
    ok: boolean;
    enrollment?: TrainingEnrollmentRecord;
    error?: string;
  }> {
    try {
      const response = await fetch("/api/training", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await response.json()) as {
        enrollment?: TrainingEnrollmentRecord;
        error?: string;
      };
      if (!response.ok || !data.enrollment) {
        return {
          ok: false,
          error:
            data.error ||
            "Não foi possível enviar sua solicitação de vaga agora.",
        };
      }
      if (adminToken) {
        setAdminTrainingLeads((prev) => [data.enrollment!, ...prev]);
      }
      return { ok: true, enrollment: data.enrollment };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao registrar solicitação. Tente novamente.",
      };
    }
  }

  async function handleAdminClaim(
    password: string,
    confirmPassword: string
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const response = await fetch("/api/admin/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const data = (await response.json()) as {
        token?: string;
        source?: "env" | "claimed" | "unclaimed";
        error?: string;
      };
      if (!response.ok || !data.token) {
        return {
          ok: false,
          error: data.error || "Não foi possível configurar a senha.",
        };
      }
      setAdminToken(data.token);
      setAdminConfig({ configured: true, source: data.source ?? "claimed" });
      await fetchAdminWorkspaceData(data.token);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao configurar acesso administrativo.",
      };
    }
  }

  async function handleAdminLogin(
    password: string
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as {
        token?: string;
        source?: "env" | "claimed" | "unclaimed";
        error?: string;
      };
      if (!response.ok || !data.token) {
        return {
          ok: false,
          error: data.error || "Senha de administrador inválida.",
        };
      }
      setAdminToken(data.token);
      setAdminConfig({ configured: true, source: data.source ?? "claimed" });
      await fetchAdminWorkspaceData(data.token);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao validar acesso administrativo.",
      };
    }
  }

  async function handleAdminLogout() {
    const tokenToRevoke = adminToken;
    setAdminToken(null);
    setAdminAppointments([]);
    setAdminTrainingLeads([]);
    setAdminWorkspaceOpen(false);
    if (!tokenToRevoke) return;
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenToRevoke}` },
      });
    } catch {
      // Token cleared from memory regardless
    }
  }

  async function handleAdminUpdateStage(
    id: string,
    payload: StageUpdatePayload
  ): Promise<{ ok: boolean; error?: string }> {
    if (!adminToken) {
      return {
        ok: false,
        error: "Faça login como administrador para editar etapas.",
      };
    }
    try {
      const response = await fetch(
        `/api/appointments/${encodeURIComponent(id)}/stage`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(payload),
        }
      );
      const data = (await response.json()) as {
        appointment?: AppointmentRecord;
        occupiedByDate?: OccupiedSlotsByDate;
        error?: string;
      };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error ||
            "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok || !data.appointment) {
        return {
          ok: false,
          error: data.error || "Não foi possível atualizar a etapa.",
        };
      }
      if (data.occupiedByDate) {
        setOccupiedByDate(data.occupiedByDate);
      }
      setAdminAppointments((prev) =>
        prev.map((item) => (item.id === id ? data.appointment! : item))
      );
      setTrackedAppointment((prev) =>
        prev && prev.id === id ? data.appointment! : prev
      );
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao atualizar etapa do serviço.",
      };
    }
  }

  async function handleAdminUpdateTrainingStatus(
    id: string,
    status: TrainingLeadStatus
  ): Promise<{ ok: boolean; error?: string }> {
    if (!adminToken) {
      return {
        ok: false,
        error: "Faça login como administrador para atualizar solicitações.",
      };
    }
    try {
      const response = await fetch(
        `/api/training/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ status }),
        }
      );
      const data = (await response.json()) as {
        enrollment?: TrainingEnrollmentRecord;
        error?: string;
      };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error ||
            "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok || !data.enrollment) {
        return {
          ok: false,
          error: data.error || "Não foi possível atualizar a solicitação.",
        };
      }
      setAdminTrainingLeads((prev) =>
        prev.map((item) => (item.id === id ? data.enrollment! : item))
      );
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao atualizar solicitação.",
      };
    }
  }

  async function handleAdminSavePricing(
    pricing: ServicePricingMap
  ): Promise<{ ok: boolean; error?: string }> {
    if (!adminToken) {
      return {
        ok: false,
        error: "Faça login como administrador para editar valores.",
      };
    }
    try {
      const response = await fetch("/api/services/pricing", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ pricing }),
      });
      const data = (await response.json()) as {
        pricing?: ServicePricingMap;
        error?: string;
      };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error ||
            "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok || !data.pricing) {
        return {
          ok: false,
          error: data.error || "Não foi possível salvar os valores.",
        };
      }
      setServicePricing(data.pricing);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao salvar valores dos serviços.",
      };
    }
  }

  async function handleSubmitReview(input: ReviewFormInput): Promise<{
    ok: boolean;
    review?: ServiceReviewRecord;
    error?: string;
  }> {
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await response.json()) as {
        review?: ServiceReviewRecord;
        error?: string;
      };
      if (!response.ok || !data.review) {
        return {
          ok: false,
          error:
            data.error || "Não foi possível publicar sua avaliação agora.",
        };
      }
      setReviews((prev) => [data.review!, ...prev]);
      return { ok: true, review: data.review };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao enviar avaliação. Tente novamente.",
      };
    }
  }

  async function handleAdminUploadStagePhoto(
    appointmentId: string,
    stageIndex: number,
    imageDataUrl: string,
    caption: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (!adminToken) {
      return { ok: false, error: "Faça login como administrador." };
    }
    try {
      const response = await fetch(
        `/api/appointments/${encodeURIComponent(appointmentId)}/stage-photos`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ stageIndex, imageDataUrl, caption }),
        }
      );
      const data = (await response.json()) as {
        appointment?: AppointmentRecord;
        error?: string;
      };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error || "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok || !data.appointment) {
        return {
          ok: false,
          error: data.error || "Não foi possível anexar a foto.",
        };
      }
      setAdminAppointments((prev) =>
        prev.map((item) =>
          item.id === appointmentId ? data.appointment! : item
        )
      );
      setTrackedAppointment((prev) =>
        prev && prev.id === appointmentId ? data.appointment! : prev
      );
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao enviar imagem da etapa.",
      };
    }
  }

  async function handleAdminDeleteStagePhoto(
    appointmentId: string,
    photoId: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (!adminToken) {
      return { ok: false, error: "Faça login como administrador." };
    }
    try {
      const response = await fetch(
        `/api/appointments/${encodeURIComponent(
          appointmentId
        )}/stage-photos/${encodeURIComponent(photoId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${adminToken}` },
        }
      );
      const data = (await response.json()) as {
        appointment?: AppointmentRecord;
        error?: string;
      };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error || "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok || !data.appointment) {
        return {
          ok: false,
          error: data.error || "Não foi possível remover a foto.",
        };
      }
      setAdminAppointments((prev) =>
        prev.map((item) =>
          item.id === appointmentId ? data.appointment! : item
        )
      );
      setTrackedAppointment((prev) =>
        prev && prev.id === appointmentId ? data.appointment! : prev
      );
      return { ok: true };
    } catch {
      return { ok: false, error: "Erro de conexão ao remover imagem." };
    }
  }

  async function handleAdminSendStageWhatsApp(
    appointmentId: string,
    stageIndex: number
  ): Promise<WhatsAppDispatchResult> {
    if (!adminToken) {
      return { ok: false, error: "Faça login como administrador." };
    }
    try {
      const response = await fetch(
        `/api/appointments/${encodeURIComponent(appointmentId)}/whatsapp-stage`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ stageIndex }),
        }
      );
      const data = (await response.json()) as {
        appointment?: AppointmentRecord;
        deliveryMode?: "cloud_api" | "whatsapp_link";
        whatsappUrl?: string;
        message?: string;
        stagePhotoUrls?: string[];
        error?: string;
      };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error || "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok || !data.appointment) {
        return {
          ok: false,
          error:
            data.error || "Não foi possível preparar o envio via WhatsApp.",
        };
      }
      setAdminAppointments((prev) =>
        prev.map((item) =>
          item.id === appointmentId ? data.appointment! : item
        )
      );
      setTrackedAppointment((prev) =>
        prev && prev.id === appointmentId ? data.appointment! : prev
      );
      return {
        ok: true,
        deliveryMode: data.deliveryMode,
        whatsappUrl: data.whatsappUrl,
        message: data.message,
        stagePhotoUrls: data.stagePhotoUrls,
      };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao gerar mensagem do WhatsApp.",
      };
    }
  }

  async function handleAdminUpdateMaintenance(
    appointmentId: string,
    payload: MaintenanceUpdatePayload
  ): Promise<{ ok: boolean; error?: string }> {
    if (!adminToken) {
      return { ok: false, error: "Faça login como administrador." };
    }
    try {
      const response = await fetch(
        `/api/appointments/${encodeURIComponent(appointmentId)}/maintenance`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(payload),
        }
      );
      const data = (await response.json()) as {
        appointment?: AppointmentRecord;
        occupiedByDate?: OccupiedSlotsByDate;
        error?: string;
      };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error || "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok || !data.appointment) {
        return {
          ok: false,
          error: data.error || "Não foi possível atualizar a manutenção.",
        };
      }
      if (data.occupiedByDate) {
        setOccupiedByDate(data.occupiedByDate);
      }
      setAdminAppointments((prev) =>
        prev.map((item) =>
          item.id === appointmentId ? data.appointment! : item
        )
      );
      setTrackedAppointment((prev) =>
        prev && prev.id === appointmentId ? data.appointment! : prev
      );
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao salvar manutenção pós-serviço.",
      };
    }
  }

  async function handleAdminSendMaintenanceWhatsApp(
    appointmentId: string,
    payload: MaintenanceWhatsAppPayload
  ): Promise<MaintenanceWhatsAppResult> {
    if (!adminToken) {
      return { ok: false, error: "Faça login como administrador." };
    }
    try {
      const response = await fetch(
        `/api/appointments/${encodeURIComponent(
          appointmentId
        )}/whatsapp-maintenance`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(payload),
        }
      );
      const data = (await response.json()) as {
        appointment?: AppointmentRecord;
        deliveryMode?: "cloud_api" | "whatsapp_link";
        whatsappUrl?: string;
        message?: string;
        occupiedByDate?: OccupiedSlotsByDate;
        error?: string;
      };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error || "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok || !data.appointment) {
        return {
          ok: false,
          error:
            data.error || "Não foi possível gerar lembrete de manutenção.",
        };
      }
      if (data.occupiedByDate) {
        setOccupiedByDate(data.occupiedByDate);
      }
      setAdminAppointments((prev) =>
        prev.map((item) =>
          item.id === appointmentId ? data.appointment! : item
        )
      );
      setTrackedAppointment((prev) =>
        prev && prev.id === appointmentId ? data.appointment! : prev
      );
      return {
        ok: true,
        deliveryMode: data.deliveryMode,
        whatsappUrl: data.whatsappUrl,
        message: data.message,
      };
    } catch {
      return {
        ok: false,
        error: "Erro de conexão ao gerar lembrete pelo WhatsApp.",
      };
    }
  }

  async function handleAdminCreateGalleryItem(
    payload: CreateBeforeAfterPayload
  ): Promise<{ ok: boolean; error?: string }> {
    if (!adminToken) {
      return { ok: false, error: "Faça login como administrador." };
    }
    try {
      const response = await fetch("/api/gallery", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        item?: BeforeAfterItem;
        error?: string;
      };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error || "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok || !data.item) {
        return {
          ok: false,
          error: data.error || "Não foi possível publicar na galeria.",
        };
      }
      setGalleryItems((prev) => [data.item!, ...prev]);
      return { ok: true };
    } catch {
      return { ok: false, error: "Erro de conexão ao salvar na galeria." };
    }
  }

  async function handleAdminDeleteGalleryItem(
    id: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (!adminToken) {
      return { ok: false, error: "Faça login como administrador." };
    }
    try {
      const response = await fetch(`/api/gallery/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await response.json()) as { error?: string };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error || "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok) {
        return {
          ok: false,
          error: data.error || "Não foi possível excluir o item da galeria.",
        };
      }
      setGalleryItems((prev) => prev.filter((item) => item.id !== id));
      return { ok: true };
    } catch {
      return { ok: false, error: "Erro de conexão ao remover item." };
    }
  }

  async function handleAdminDeleteReview(
    id: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (!adminToken) {
      return { ok: false, error: "Faça login como administrador." };
    }
    try {
      const response = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await response.json()) as { error?: string };
      if (response.status === 401) {
        setAdminToken(null);
        setAdminAppointments([]);
        setAdminTrainingLeads([]);
        return {
          ok: false,
          error:
            data.error || "Sessão de administrador expirada. Entre novamente.",
        };
      }
      if (!response.ok) {
        return {
          ok: false,
          error: data.error || "Não foi possível excluir a avaliação.",
        };
      }
      setReviews((prev) => prev.filter((item) => item.id !== id));
      return { ok: true };
    } catch {
      return { ok: false, error: "Erro de conexão ao excluir avaliação." };
    }
  }

  function handleOpenAdminWorkspace() {
    setAdminWorkspaceOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (adminToken) {
      fetchAdminWorkspaceData(adminToken);
    }
  }

  function handleOpenChat(initialQuestion?: string) {
    if (initialQuestion) {
      setChatInitialPrompt(initialQuestion);
    }
    setChatOpen(true);
  }

  if (adminWorkspaceOpen) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#09090B] text-zinc-200 flex items-center justify-center p-6 text-sm">
            Carregando painel administrativo...
          </div>
        }
      >
        <AdminDashboard
          isAdmin={Boolean(adminToken)}
          adminConfig={adminConfig}
          appointments={adminAppointments}
          trainingEnrollments={adminTrainingLeads}
          servicePricing={servicePricing}
          galleryItems={galleryItems}
          reviews={reviews}
          isLoadingData={isLoadingAdminData}
          onExitToPublicSite={() => setAdminWorkspaceOpen(false)}
          onAdminClaim={handleAdminClaim}
          onAdminLogin={handleAdminLogin}
          onAdminLogout={handleAdminLogout}
          onAdminUpdateStage={handleAdminUpdateStage}
          onAdminUploadStagePhoto={handleAdminUploadStagePhoto}
          onAdminDeleteStagePhoto={handleAdminDeleteStagePhoto}
          onAdminSendStageWhatsApp={handleAdminSendStageWhatsApp}
          onAdminCreateGalleryItem={handleAdminCreateGalleryItem}
          onAdminDeleteGalleryItem={handleAdminDeleteGalleryItem}
          onAdminDeleteReview={handleAdminDeleteReview}
          onAdminUpdateTrainingStatus={handleAdminUpdateTrainingStatus}
          onAdminSavePricing={handleAdminSavePricing}
          onAdminUpdateMaintenance={handleAdminUpdateMaintenance}
          onAdminSendMaintenanceWhatsApp={handleAdminSendMaintenanceWhatsApp}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <Navbar
        onBookClick={scrollToBooking}
        onTrackClick={scrollToTracking}
      />

      {adminToken && (
        <div className="border-b border-[#F5B800]/30 bg-[#1B180B] px-4 py-2 text-xs text-zinc-200">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck
                className="h-3.5 w-3.5 text-[#F5B800] shrink-0"
                aria-hidden="true"
              />
              Sessão de administrador ativa (visualizando site público)
            </span>
            <button
              type="button"
              onClick={handleOpenAdminWorkspace}
              className="font-semibold text-[#F5B800] hover:underline cursor-pointer whitespace-nowrap"
            >
              Voltar ao Painel Admin
            </button>
          </div>
        </div>
      )}

      <main>
        <MobileQuickShortcuts onNavigateShortcut={handleMobileShortcut} />

        <HeroSection
          onBookClick={scrollToBooking}
          onTrackClick={scrollToTracking}
          onServicesClick={scrollToServices}
          onOpenChat={() => handleOpenChat()}
        />

        <ServicesSection
          servicePricing={servicePricing}
          onSelectForBooking={handleSelectServiceForBooking}
        />

        <StudioAuthoritySection />

        <BeforeAfterGallerySection
          items={galleryItems}
          onBookService={(sid) =>
            handleSelectServiceForBooking(sid, "hatch_sedan")
          }
        />

        <TrainingSection
          onOpenChat={handleOpenChat}
          onSubmitTraining={handleSubmitTraining}
        />

        <BookingAndHistorySection
          servicePricing={servicePricing}
          occupiedByDate={occupiedByDate}
          preselectedServiceId={preselectedServiceId}
          preselectedVehicleSize={preselectedVehicleSize}
          trackedAppointment={trackedAppointment}
          trackError={trackError}
          isTracking={isTracking}
          isAdmin={Boolean(adminToken)}
          mobileMode={mobileBookingMode}
          onChangeMobileMode={setMobileBookingMode}
          onCreateAppointment={handleCreateAppointment}
          onTrackAppointment={handleTrackAppointment}
          onClearTrackedAppointment={() => {
            setTrackedAppointment(null);
            setTrackError(null);
          }}
          onOpenAdminWorkspace={handleOpenAdminWorkspace}
        />

        <ReviewsSection
          reviews={reviews}
          onSubmitReview={handleSubmitReview}
        />

        <FaqSection onOpenChat={handleOpenChat} />
      </main>

      <ContactFooterSection
        onOpenChat={() => handleOpenChat()}
        onOpenAdmin={handleOpenAdminWorkspace}
      />

      <ConciergeChatWidget
        isOpen={chatOpen}
        initialPrompt={chatInitialPrompt}
        onOpen={() => setChatOpen(true)}
        onClose={() => setChatOpen(false)}
        onClearInitialPrompt={() => setChatInitialPrompt(null)}
        onJumpToBooking={scrollToBooking}
      />
    </div>
  );
}
