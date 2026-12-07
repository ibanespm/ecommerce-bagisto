import { IMAGES } from "@/utils/constants";

export const staticSeo = {
  default: {
    title: "Bagisto Headless",
    description: "Tienda en línea con Bagisto",
    image: IMAGES.logo,
    canonical: "/",
  },
  register : {
    title: "Registro",
    description: "Regístrate en Bagisto Headless",
    image: IMAGES.logo,
    canonical: "/customer/register",
  },
  login: {
    title: "Iniciar sesión",
    description: "Inicia sesión en Bagisto Headless",
    image: IMAGES.logo,
    canonical: "/customer/login",
  },
  forget:{
    title: "Recuperar contraseña",
  description: "Recupera tu cuenta restableciendo tu contraseña.",
  image: IMAGES.logo,
  canonical: "/customer/forget-password",
  }
};
