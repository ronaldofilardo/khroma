/** Converte objeto plano com possíveis arrays em FormData para Server Actions. */
export function buildFormData(payload: Record<string, unknown>): FormData {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((element) => formData.append(key, String(element)));
    } else if (value !== undefined && value !== null) {
      formData.set(key, String(value));
    }
  });
  return formData;
}
