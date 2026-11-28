import CustomAxios from "../api/customAxios";
export async function aigoRequest<T>(
  path: string,
  method: "GET" | "POST" | "PATCH" = "GET",
  body?: unknown,
  revision?: number,
): Promise<T> {
  const response = await CustomAxios.request<{ data: T }>({
    url: "/v1/aigo" + path,
    method,
    data: body,
    headers: revision ? { "If-Match": String(revision) } : undefined,
  });
  return response.data.data;
}
