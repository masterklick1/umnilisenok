import { supabase } from "@/integrations/supabase/client";
import type { AccessSection } from "./access-request-sections";
export interface ChildAccessRequest {
  id: string;
  child_id: string;
  child_name: string | null;
  section: AccessSection;
  last_requested_at: string;
}
export async function accessRequest<T>(body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(
    "child-access-request",
    { body },
  );
  if (error || !data) throw new Error("access_request_unavailable");
  return data;
}
