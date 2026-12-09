import { queryClient } from "./queryClient";
import { apiPost } from "./api";

export function beginSession() {
  queryClient.clear();
}

export async function endSession(redirectTo = "/") {
  try {
    await apiPost("/auth/logout");
  } finally {
    queryClient.clear();
    window.location.assign(redirectTo);
  }
}
