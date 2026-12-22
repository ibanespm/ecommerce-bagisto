/** Departamentos del Perú (y Callao) para los formularios de dirección. */
export const DEPARTAMENTOS = [
  "Lima", "Callao", "Amazonas", "Áncash", "Apurímac", "Arequipa", "Ayacucho", "Cajamarca", "Cusco",
  "Huancavelica", "Huánuco", "Ica", "Junín", "La Libertad", "Lambayeque", "Loreto", "Madre de Dios",
  "Moquegua", "Pasco", "Piura", "Puno", "San Martín", "Tacna", "Tumbes", "Ucayali",
];

export const PAIS = "PE";

/**
 * El correo es opcional al comprar, pero Bagisto exige uno. Se guarda un correo de relleno en
 * un dominio que no existe (.invalid); el backend (Sumaq/Tienda) nunca le envía mensajes.
 */
const SIN_CORREO = "@sin-correo.invalid";

export const correoDeRelleno = (telefono: string) => `${telefono}${SIN_CORREO}`;

export const correoVisible = (correo?: string | null) =>
  correo && !correo.toLowerCase().endsWith(SIN_CORREO) ? correo : "";

/** Deja los 9 dígitos del celular o el fijo, sin espacios ni el prefijo +51. */
export const limpiarTelefono = (telefono?: string | null) => {
  const digitos = (telefono ?? "").replace(/\D/g, "");
  return digitos.length === 11 && digitos.startsWith("51") ? digitos.slice(2) : digitos;
};

export const validarTelefono = (telefono: string) =>
  /^\d{7,9}$/.test(limpiarTelefono(telefono)) || "Ingresa un número de 9 dígitos";
