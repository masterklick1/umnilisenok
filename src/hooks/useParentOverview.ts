import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  LEARNING_EVENTS,
  overviewDays,
  type OverviewActivity,
} from "@/lib/parent-overview";

export function useParentOverview(childId: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["parent-overview", user?.id, childId],
    enabled: Boolean(user?.id && childId),
    queryFn: async () => {
      const now = new Date();
      const since = overviewDays(now)[0].toISOString();
      // Paginate: the ordinary activity feed only contains the last 50 events.
      const activities: OverviewActivity[] = [];
      let partial = false;
      for (let offset = 0; offset < 5000; offset += 1000) {
        const { data, error } = await supabase
          .from("child_activity")
          .select("id, child_id, activity_type, page_path, details, created_at")
          .eq("child_id", childId)
          .in("activity_type", LEARNING_EVENTS)
          .gte("created_at", since)
          .lte("created_at", now.toISOString())
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + 999);
        if (error) throw error;
        activities.push(...((data || []) as OverviewActivity[]));
        if ((data?.length || 0) < 1000) break;
        if (offset === 4000) partial = true;
      }
      const {
        data: learned,
        error,
        count,
      } = await supabase
        .from("learning_progress")
        .select("id, subject, item, first_learned_at", { count: "exact" })
        .eq("child_id", childId)
        .gte("first_learned_at", since)
        .lte("first_learned_at", now.toISOString())
        .order("first_learned_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      if (count === null) throw new Error("Progress count unavailable");
      return {
        activities,
        learned: learned || [],
        learnedCount: count || 0,
        partial,
        checkedAt: now,
      };
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });
}
