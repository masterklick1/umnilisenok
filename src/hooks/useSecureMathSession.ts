import { useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type MathExerciseType =
  | "count" | "shapes" | "sort" | "compare" | "colors" | "bigsmall"
  | "abacus" | "building" | "3dshapes" | "patterns" | "neighbors" | "comparenum"
  | "count20" | "problems" | "measurement" | "charts" | "doubles" | "missing"
  | "count100" | "multiplication" | "puzzles" | "spatial" | "division" | "addbig";

export interface SecureMathSession {
  session_id: string;
  level: number;
  exercise_type: MathExerciseType;
  presentation: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
  status: "active" | "completed" | "failed";
}

export interface MathAnswerResult {
  correct: boolean;
  attempts: number;
  remaining_attempts: number;
  session_status: "active" | "completed" | "failed";
  reward_awarded: boolean;
  reward?: { stars: number; experience: number; tickets: number } | null;
  progress?: { stars: number; experience: number; level: number; game_tickets: number } | null;
  idempotent_replay?: boolean;
}

type RpcClient = {
  rpc(name: string, args: Record<string, unknown>): Promise<{ data: unknown; error: { message: string } | null }>;
};

const client = supabase as unknown as RpcClient;

/** Starts a server-generated exercise. The answer key never reaches the browser. */
export function useSecureMathSession() {
  const [session, setSession] = useState<SecureMathSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startSession = useCallback(async (level: number, exerciseType: MathExerciseType) => {
    setBusy(true);
    setError(null);
    try {
      const { data, error: rpcError } = await client.rpc("start_math_session", {
        p_level: level,
        p_exercise_type: exerciseType,
      });
      if (rpcError) throw new Error(rpcError.message);
      const next = data as SecureMathSession;
      if (!next?.session_id || !next.presentation) throw new Error("Сервер вернул некорректное задание");
      setSession(next);
      return next;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Не удалось начать задание";
      setError(message);
      throw cause;
    } finally {
      setBusy(false);
    }
  }, []);

  const submitAnswer = useCallback(async (answer: string) => {
    if (!session) throw new Error("Нет активного математического задания");
    setBusy(true);
    setError(null);
    try {
      const { data, error: rpcError } = await client.rpc("submit_math_answer", {
        p_session_id: session.session_id,
        p_answer: answer,
        p_request_id: crypto.randomUUID(),
      });
      if (rpcError) throw new Error(rpcError.message);
      const result = data as MathAnswerResult;
      if (!result || typeof result.correct !== "boolean") throw new Error("Сервер вернул некорректный результат");
      if (result.correct && result.reward_awarded && typeof window !== "undefined") {\n        window.dispatchEvent(new Event("user-progress-updated"));\n      }\n      setSession((current) => current ? {
        ...current,
        attempts: result.attempts,
        status: result.session_status,
      } : current);
      return result;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Не удалось проверить ответ";
      setError(message);
      throw cause;
    } finally {
      setBusy(false);
    }
  }, [session]);

  const clearSession = useCallback(() => {
    setSession(null);
    setError(null);
  }, []);

  return { session, busy, error, startSession, submitAnswer, clearSession };
}
