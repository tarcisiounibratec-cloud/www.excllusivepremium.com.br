import { FormEvent, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarPlus,
  MessageSquareText,
  Send,
  X,
} from "lucide-react";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ConciergeChatWidgetProps {
  isOpen: boolean;
  initialPrompt?: string | null;
  onOpen: () => void;
  onClose: () => void;
  onClearInitialPrompt: () => void;
  onJumpToBooking: () => void;
}

const QUICK_QUESTIONS = [
  "Qual a diferença entre PPF e Vitrificação?",
  "Quanto custa a Lavagem Premium?",
  "Quanto tempo leva o Polimento Técnico?",
  "Qual o endereço e horário em João Pessoa?",
];

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Olá! Sou o atendimento digital 24h da Excllusive Embelezamento Automotivo em João Pessoa. Como posso ajudar com seu carro hoje?",
};

export function ConciergeChatWidget({
  isOpen,
  initialPrompt,
  onOpen,
  onClose,
  onClearInitialPrompt,
  onJumpToBooking,
}: ConciergeChatWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || isLoading) return;

    setErrorText(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: messages
            .filter((m) => m.id !== "welcome")
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        setErrorText(
          data.error ||
            "Não foi possível obter resposta do atendimento automático agora."
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.reply!,
        },
      ]);
    } catch {
      setErrorText(
        "Falha de conexão com o servidor de atendimento. Tente novamente em instantes."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (isOpen && initialPrompt && initialPrompt.trim().length > 0) {
      const promptToAsk = initialPrompt.trim();
      onClearInitialPrompt();
      void sendQuestion(promptToAsk);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPrompt]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendQuestion(input);
  }

  if (!isOpen) {
    return (
      <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50">
        <button
          type="button"
          onClick={onOpen}
          aria-label="Abrir atendimento automatizado 24 horas"
          className="inline-flex h-10 sm:h-12 items-center gap-2 rounded-full bg-[#F5B800] px-4 sm:px-5 text-xs sm:text-sm font-semibold text-zinc-950 shadow-lg shadow-black/50 hover:bg-[#FACC15] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap"
        >
          <MessageSquareText className="h-4 w-4" aria-hidden="true" />
          <span>Atendimento 24h</span>
        </button>
      </div>
    );
  }

  function renderFormattedContent(text: string) {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return (
          <strong key={idx} className="font-semibold text-zinc-50">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part.replace(/^\* /gm, "• ")}</span>;
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Atendimento automatizado 24 horas Excllusive"
      className="fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-[#0D0D11] shadow-2xl shadow-black/80"
      style={{ maxHeight: "min(600px, calc(100vh - 2rem))" }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-[#121216] px-4 py-3.5">
        <div>
          <p className="font-display text-sm font-bold text-zinc-50">
            Atendimento Excllusive · 24h
          </p>
          <p className="text-xs text-[#F5B800]">
            Tire dúvidas rápidas sobre serviços, prazos e valores
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar chat de atendimento"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        ref={listRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#09090B]"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === "user"
                  ? "bg-[#F5B800] text-zinc-950 font-medium"
                  : "border border-zinc-800 bg-[#121216] text-zinc-200"
              }`}
            >
              {msg.role === "assistant"
                ? renderFormattedContent(msg.content)
                : msg.content}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="rounded-xl border border-zinc-800 bg-[#121216] px-3.5 py-2.5 text-xs text-zinc-400">
              Consultando informações do estúdio...
            </div>
          </div>
        )}

        {errorText && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorText}</span>
          </div>
        )}

        <div className="pt-2">
          <p className="text-[11px] font-medium text-zinc-500 mb-2">
            Perguntas rápidas:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                disabled={isLoading}
                onClick={() => void sendQuestion(question)}
                className="rounded-lg border border-zinc-800 bg-[#121216] px-2.5 py-1.5 text-left text-xs text-zinc-300 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-800 bg-[#121216] p-3 space-y-2.5">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label htmlFor="chat-input" className="sr-only">
            Digite sua dúvida
          </label>
          <input
            id="chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Digite sua dúvida sobre serviços..."
            className="flex-1 min-h-[42px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Enviar mensagem"
            className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-lg bg-[#F5B800] text-zinc-950 hover:bg-[#FACC15] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            onClose();
            onJumpToBooking();
          }}
          className="flex w-full min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
        >
          <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
          Ir para Agendamento Direto
        </button>
      </div>
    </div>
  );
}
