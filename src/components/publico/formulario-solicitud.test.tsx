import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogoPublico, ConfiguracionPublica } from "@/lib/api/tipos";
import type { EstadoCaptcha } from "@/lib/publico/captcha";
import { FormularioSolicitud } from "./formulario-solicitud";

const enviarSolicitud = vi.hoisted(() => vi.fn());
const montajes = vi.hoisted(() => ({ total: 0 }));

vi.mock("@/app/(publico)/acciones", () => ({
  enviarSolicitud,
  consultarDisponibilidad: vi.fn(),
}));

// Los datos de la reserva no importan aquí: solo el estado del CAPTCHA.
vi.mock("@/lib/reservas/formulario", async (original) => ({
  ...(await original<typeof import("@/lib/reservas/formulario")>()),
  validarReserva: () => ({ erroresCampo: {}, erroresPlan: [] }),
}));

// Widget falso: cuenta los montajes (cada reinicio es uno nuevo) y deja "resolver" la verificación.
vi.mock("./widget-captcha", () => ({
  WidgetCaptcha: ({ estado, onToken }: { estado: EstadoCaptcha; onToken: (t: string | null) => void }) => {
    useEffect(() => {
      montajes.total++;
    }, []);
    if (estado.tipo !== "widget") return estado.tipo === "no-disponible" ? <p>CAPTCHA no disponible</p> : null;
    return (
      <button type="button" onClick={() => onToken(`token-${montajes.total}`)}>
        Verificar con {estado.proveedor}
      </button>
    );
  },
}));

function config(captcha: ConfiguracionPublica["captcha"]): ConfiguracionPublica {
  return {
    campamento: { nombre: "Campamento", direccion: null, telefono: null, email: null },
    personasMinimas: 10,
    capacidadMaximaTotal: null,
    solicitudPublicaHabilitada: true,
    disponibilidadPublica: false,
    preciosPublicos: false,
    coincidencias: { modo: "permitir", descripcion: "" },
    captcha,
    maxDiasConsulta: 90,
  };
}

const catalogo: CatalogoPublico = { preciosPublicos: false, habitaciones: [], comidas: [] };

function pintar(captcha: ConfiguracionPublica["captcha"]) {
  render(<FormularioSolicitud config={config(captcha)} catalogo={catalogo} hoy="2027-01-01" />);
}

const boton = () => screen.getByRole("button", { name: "Enviar solicitud" });

beforeEach(() => {
  montajes.total = 0;
  enviarSolicitud.mockReset();
  window.scrollTo = vi.fn();
});

describe("FormularioSolicitud con CAPTCHA", () => {
  it("sin CAPTCHA envía sin token", async () => {
    enviarSolicitud.mockResolvedValue({ ok: false, status: 409, mensaje: "Ocupado", mensajes: ["Ocupado"], cuerpo: null });
    pintar({ activo: false, proveedor: null, clavePublica: null });
    await userEvent.click(boton());
    expect(enviarSolicitud).toHaveBeenCalledWith(expect.anything(), "", null);
  });

  it("activo sin clave pública: avisa y no deja enviar", async () => {
    pintar({ activo: true, proveedor: "recaptcha", clavePublica: null });
    expect(screen.getByText("CAPTCHA no disponible")).toBeInTheDocument();
    expect(boton()).toBeDisabled();
  });

  it("pide completar la verificación antes de enviar", async () => {
    pintar({ activo: true, proveedor: "hcaptcha", clavePublica: "k" });
    await userEvent.click(boton());
    expect(screen.getByText("Completa la verificación antes de enviar.")).toBeInTheDocument();
    expect(enviarSolicitud).not.toHaveBeenCalled();
  });

  it("envía el token y, tras un 400 por CAPTCHA, reinicia el widget y lo explica", async () => {
    enviarSolicitud.mockResolvedValue({
      ok: false,
      status: 400,
      mensaje: "Token de CAPTCHA no válido",
      mensajes: ["Token de CAPTCHA no válido"],
      cuerpo: null,
    });
    pintar({ activo: true, proveedor: "turnstile", clavePublica: "k" });
    expect(montajes.total).toBe(1);

    await userEvent.click(screen.getByRole("button", { name: "Verificar con turnstile" }));
    await userEvent.click(boton());
    expect(enviarSolicitud).toHaveBeenCalledWith(expect.anything(), "", "token-1");

    expect(await screen.findByText("Vuelve a completar la verificación")).toBeInTheDocument();
    expect(screen.getByText(/No se pudo comprobar la verificación anti-spam/)).toBeInTheDocument();
    expect(montajes.total).toBe(2);

    // El token anterior ya no vale: hay que verificar de nuevo.
    await userEvent.click(boton());
    expect(screen.getByText("Completa la verificación antes de enviar.")).toBeInTheDocument();
    expect(enviarSolicitud).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Verificar con turnstile" }));
    await userEvent.click(boton());
    expect(enviarSolicitud).toHaveBeenLastCalledWith(expect.anything(), "", "token-2");
  });

  it("un error que no es del CAPTCHA conserva su mensaje", async () => {
    enviarSolicitud.mockResolvedValue({ ok: false, status: 409, mensaje: "Fechas ocupadas", mensajes: ["Fechas ocupadas"], cuerpo: null });
    pintar({ activo: true, proveedor: "recaptcha", clavePublica: "k" });
    await userEvent.click(screen.getByRole("button", { name: "Verificar con recaptcha" }));
    await userEvent.click(boton());
    expect(await screen.findByText("Las fechas elegidas no están disponibles")).toBeInTheDocument();
    expect(screen.getByText("Fechas ocupadas")).toBeInTheDocument();
  });
});
