import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { membershipRequest } from "@/lib/membership";

export function useMembershipAccessLoading(): boolean {
  const { user, isDemo } = useAuth();
  const enabled = import.meta.env.VITE_PADDLE_MEMBERSHIP_ENABLED === "true";
  const access = useQuery({
    queryKey: ["membership-access", user?.id],
    enabled: enabled && Boolean(user && !isDemo),
    queryFn: () => membershipRequest<{ paid: boolean }>("access"),
    refetchInterval: 10000,
    retry: 1,
  });
  return enabled && Boolean(user && !isDemo) && access.isLoading;
}

export function useHasFullAccess(): boolean {
  const { user, isDemo } = useAuth();
  const enabled = import.meta.env.VITE_PADDLE_MEMBERSHIP_ENABLED === "true";
  const access = useQuery({
    queryKey: ["membership-access", user?.id],
    enabled: enabled && Boolean(user && !isDemo),
    queryFn: () => membershipRequest<{ paid: boolean }>("access"),
    refetchInterval: 10000,
    retry: 1,
  });
  return !enabled || access.data?.paid === true;
}
