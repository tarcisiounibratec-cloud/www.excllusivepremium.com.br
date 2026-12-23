import { FormEvent, useState } from "react";
import { Check, GraduationCap, Users, User } from "lucide-react";
import {
  TRAINING_PROGRAM,
  TrainingEnrollmentRecord,
  TrainingFocus,
  TrainingModality,
} from "../data/studioData";
import { formatPhoneInput } from "../utils/booking";
import {
  TrainingFormInput,
  TrainingValidationErrors,
  validateTrainingInput,
} from "../utils/training";
import { StudioImage } from "./StudioImage";

interface TrainingSectionProps {
  onOpenChat: (initialQuestion?: string) => void;
  onSubmitTraining: (input: TrainingFormInput) => Promise<{
    ok: boolean;
    enrollment?: TrainingEnrollmentRecord;
    error?: string;
  }>;
}

const FOCUS_OPTIONS: Array<{ value: TrainingFocus; label: string }> = [
  {
    value: "completo",
    label: "Formação Completa (Execução, Precificação e Pós-Venda)",
  },
  {
    value: "tecnico",
    label: "Execução Técnica (PPF, Polimento, Vitrificação e Lavagem)",
  },
  {
    value: "gestao_pos_venda",
    label: "Precificação Estratégica, Vendas e Pós-Venda",
  },
];

const EXPERIENCE_LEVELS = [
  "Iniciante (quero entrar no mercado)",
  "Já atuo na área e quero me aperfeiçoar",
  "Dono de estética ou loja automotiva",
];

export function TrainingSection({
  onOpenChat,
  onSubmitTraining,
}: TrainingSectionProps) {
  const [selectedModality, setSelectedModality] =
    useState<TrainingModality>("individual");
  const [focus, setFocus] = useState<TrainingFocus>("completo");
  const [studentName, setStudentName] = useState("");
  const [phone, setPhone] = useState("");
  const [experienceLevel, setExperienceLevel] = useState(EXPERIENCE_LEVELS[0]);
  const [errors, setErrors] = useState<TrainingValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latestEnrollment, setLatestEnrollment] =
    useState<TrainingEnrollmentRecord | null>(null);

  const activeModality =
    TRAINING_PROGRAM.modalities.find((m) => m.id === selectedModality) ??
    TRAINING_PROGRAM.modalities[0];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formValues: TrainingFormInput = {
      studentName,
      phone,
      modality: selectedModality,
      focus,
      experienceLevel,
    };

    const validation = validateTrainingInput(formValues);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setLatestEnrollment(null);
      setSubmitError(null);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    const result = await onSubmitTraining(formValues);
    setIsSubmitting(false);

    if (!result.ok || !result.enrollment) {
      setSubmitError(
        result.error || "Não foi possível registrar sua solicitação agora."
      );
      return;
    }

    setLatestEnrollment(result.enrollment);
    setErrors({});
    setStudentName("");
    setPhone("");
  }

  return (
    <section
      id="cursos"
      className="scroll-mt-16 py-10 lg:py-20 border-b border-zinc-800/80 bg-[#0B0B0E]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end">
          <div className="lg:col-span-7">
            <p className="text-xs sm:text-sm font-medium text-[#F5B800]">
              Academia Excllusive · {TRAINING_PROGRAM.yearsExperience} Anos de
              Experiência
            </p>
            <h2
              className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-50"
              style={{ textWrap: "balance" }}
            >
              Cursos e Treinamentos: Método {TRAINING_PROGRAM.methodName}
            </h2>
            <p className="mt-2 sm:mt-3 text-sm sm:text-base leading-relaxed text-zinc-300">
              Aprenda técnicas exclusivas desenvolvidas ao longo de{" "}
              <strong className="text-zinc-100">
                16 anos de experiência prática
              </strong>{" "}
              em estética automotiva. Formação presencial individual ou em
              turmas reduzidas, cobrindo execução técnica, precificação e
              pós-venda.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-2">
            <div
              role="group"
              aria-label="Modalidade do treinamento Seja Excllusivo"
              className="inline-flex rounded-lg border border-zinc-800 bg-[#121216] p-1"
            >
              <button
                type="button"
                onClick={() => setSelectedModality("individual")}
                aria-pressed={selectedModality === "individual"}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedModality === "individual"
                    ? "bg-[#F5B800] text-zinc-950"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                Individual
              </button>
              <button
                type="button"
                onClick={() => setSelectedModality("turma")}
                aria-pressed={selectedModality === "turma"}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedModality === "turma"
                    ? "bg-[#F5B800] text-zinc-950"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Em Turmas
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left: Photo + Active Modality + 3 Method Pillars */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4 sm:gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 rounded-2xl border border-zinc-800 bg-[#101014] p-4 sm:p-6 items-stretch">
              <div className="sm:col-span-5 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 h-44 sm:h-auto sm:aspect-auto">
                <StudioImage
                  src={TRAINING_PROGRAM.imageUrl}
                  alt={TRAINING_PROGRAM.imageAlt}
                  className="h-full w-full object-cover"
                  fallbackTitle="Método Seja Excllusivo"
                />
              </div>

              <div className="sm:col-span-7 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
                    <span className="font-semibold text-[#F5B800] whitespace-nowrap">
                      {activeModality.subtitle}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      {activeModality.duration}
                    </span>
                  </div>
                  <h3 className="mt-1 sm:mt-1.5 font-display text-xl sm:text-2xl font-bold text-zinc-50">
                    {activeModality.title}
                  </h3>
                  <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed text-zinc-300">
                    {activeModality.description}
                  </p>
                </div>

                <ul className="mt-3 sm:mt-4 space-y-1.5 sm:space-y-2 border-t border-zinc-800 pt-3 sm:pt-4">
                  {activeModality.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs sm:text-sm text-zinc-300"
                    >
                      <Check
                        className="h-4 w-4 text-[#F5B800] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex overflow-x-auto no-scrollbar snap-x gap-3 md:grid md:grid-cols-3 md:gap-4">
              {TRAINING_PROGRAM.pillars.map((pillar) => (
                <div
                  key={pillar.code}
                  className="min-w-[245px] md:min-w-0 shrink-0 md:shrink snap-start rounded-xl border border-zinc-800 bg-[#101014] p-4 sm:p-5"
                >
                  <p className="text-xs font-mono tabular-nums text-[#F5B800]">
                    Pilar {pillar.code}
                  </p>
                  <h4 className="mt-1.5 text-sm font-semibold text-zinc-100 leading-snug">
                    {pillar.title}
                  </h4>
                  <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed text-zinc-400">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Direct Course Enrollment Form */}
          <div className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-[#101014] p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-zinc-50">
                    Inscreva-se no Seja Excllusivo
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Modalidade selecionada:{" "}
                    <strong className="text-[#F5B800]">
                      {activeModality.title}
                    </strong>
                  </p>
                </div>
                <GraduationCap
                  className="h-5 w-5 text-[#F5B800] shrink-0"
                  aria-hidden="true"
                />
              </div>

              {latestEnrollment && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 text-sm text-emerald-200"
                >
                  <p className="font-semibold text-emerald-300">
                    Pré-inscrição registrada
                  </p>
                  <p className="mt-1 text-zinc-200">
                    Protocolo do aluno:{" "}
                    <strong className="font-mono text-[#F5B800] tabular-nums">
                      {latestEnrollment.protocol}
                    </strong>
                    . Nossa equipe recebeu sua solicitação para a próxima agenda
                    em João Pessoa.
                  </p>
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200"
                >
                  {submitError}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="training-student-name"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Nome completo do aluno
                  </label>
                  <input
                    id="training-student-name"
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Ex: Gabriel Medeiros"
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                  />
                  {errors.studentName && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.studentName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="training-phone"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    WhatsApp / Telefone
                  </label>
                  <input
                    id="training-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                    placeholder="(83) 98813-3869"
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-rose-400">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="training-focus"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Trilha de aprendizado
                  </label>
                  <select
                    id="training-focus"
                    value={focus}
                    onChange={(e) => setFocus(e.target.value as TrainingFocus)}
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                  >
                    {FOCUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="training-experience"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Momento profissional
                  </label>
                  <select
                    id="training-experience"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                  >
                    {EXPERIENCE_LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[46px] rounded-lg bg-[#F5B800] px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-[#FACC15] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {isSubmitting
                    ? "Registrando solicitação..."
                    : `Solicitar Vaga (${selectedModality === "individual" ? "Individual" : "Turma"})`}
                </button>
              </form>
            </div>

            <div className="mt-5 border-t border-zinc-800 pt-4">
              <button
                type="button"
                onClick={() =>
                  onOpenChat(
                    "Como funciona o curso Seja Excllusivo e o que está incluso?"
                  )
                }
                className="w-full text-center text-xs font-medium text-zinc-400 hover:text-[#F5B800] transition-colors cursor-pointer"
              >
                Tirar dúvida sobre o método Seja Excllusivo no chat 24h
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
