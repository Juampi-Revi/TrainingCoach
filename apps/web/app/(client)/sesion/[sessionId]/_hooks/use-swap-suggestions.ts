import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import type { ExerciseSwapSuggestionsResponse, GymEquipmentProfile } from "@regen/types";

export function useSwapSuggestions(
  sessionId: string,
  wseId: string,
  gym: GymEquipmentProfile,
) {
  const { api } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<ExerciseSwapSuggestionsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSuggestions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.post<ExerciseSwapSuggestionsResponse>(
        `/client/sessions/${sessionId}/exercises/${wseId}/swap-suggestions`,
        { gym },
      );
      setData(res);
    } catch {
      toast.error("No se pudieron cargar reemplazos");
    } finally {
      setLoading(false);
    }
  }, [api, gym, sessionId, toast, wseId]);

  useEffect(() => {
    void fetchSuggestions();
  }, [fetchSuggestions]);

  return { data, loading };
}
