import { describe, expect, it } from "vitest";
import type { RegistroAuditoria } from "./api/tipos";
import { filtrarAuditoria, interpretarAccion, leerFiltrosAuditoria, resumirAgente } from "./auditoria";

function registro(accion: string, extra: Partial<RegistroAuditoria> = {}): RegistroAuditoria {
  const [, recurso] = accion.split(" ");
  return {
    id: Math.random(),
    accion,
    recurso,
    payload: null,
    actorId: 1,
    actorEmail: "admin@yumuri.cu",
    actorRol: "admin",
    ip: "10.0.0.1",
    userAgent: null,
    fecha: "2026-12-10T12:00:00Z",
    ...extra,
  };
}

describe("interpretarAccion", () => {
  it.each([
    ["POST /reservaciones", "Creó una reserva", "/reservas"],
    ["POST /reservaciones/12/aprobar", "Aprobó la reserva #12", "/reservas/12"],
    ["POST /reservaciones/12/cancelar", "Canceló la reserva #12", "/reservas/12"],
    ["PATCH /comidas/4", "Modificó la comida #4", "/comidas/4"],
    ["DELETE /habitaciones/2", "Eliminó la habitación #2", null],
    ["PATCH /usuarios/7", "Modificó el usuario #7", "/usuarios/7"],
    ["GET /reservaciones", "Consultó las reservas", "/reservas"],
    ["GET /reservaciones/5/conflictos", "Consultó los solapes de la reserva #5", "/reservas/5"],
    ["GET /comidas/3/reservas-afectadas", "Consultó las reservas afectadas por un precio de la comida #3", "/comidas/3"],
    ["POST /auth/login", "Inició sesión", null],
    ["PATCH /auth/me/password", "Cambió su contraseña", null],
    ["GET /auditoria", "Consultó la auditoría", "/auditoria"],
    ["POST /desconocido", "POST /desconocido", null],
  ])("%s → %s", (accion, descripcion, enlace) => {
    const r = interpretarAccion(registro(accion));
    expect(r.descripcion).toBe(descripcion);
    expect(r.enlace).toBe(enlace);
  });

  it("ignora la query de la ruta", () => {
    expect(interpretarAccion(registro("GET /comidas/3/reservas-afectadas?precio=4")).enlace).toBe("/comidas/3");
  });
});

describe("filtros de auditoría", () => {
  const registros = [
    registro("GET /reservaciones"),
    registro("POST /reservaciones/1/aprobar", { actorEmail: "staff@yumuri.cu", actorRol: "staff" }),
    registro("PATCH /comidas/2"),
    registro("DELETE /usuarios/9", { ip: "192.168.1.5" }),
    registro("POST /auth/login", { actorEmail: null }),
  ];

  it("lee solo valores conocidos", () => {
    expect(leerFiltrosAuditoria({ tipo: "cambios", q: "  ana " })).toEqual({ tipo: "cambios", q: "ana" });
    expect(leerFiltrosAuditoria({ tipo: "BORRAR" })).toEqual({ tipo: null, q: "" });
  });

  it("filtra por tipo", () => {
    expect(filtrarAuditoria(registros, { tipo: "cambios", q: "" })).toHaveLength(3);
    expect(filtrarAuditoria(registros, { tipo: "POST", q: "" })).toHaveLength(1);
    expect(filtrarAuditoria(registros, { tipo: "sesiones", q: "" })[0].accion).toBe("POST /auth/login");
    expect(filtrarAuditoria(registros, { tipo: "GET", q: "" })).toHaveLength(1);
    expect(filtrarAuditoria(registros, { tipo: "DELETE", q: "" })[0].accion).toBe("DELETE /usuarios/9");
  });

  it("busca en actor, IP y descripción sin distinguir acentos", () => {
    expect(filtrarAuditoria(registros, { tipo: null, q: "staff" })).toHaveLength(1);
    expect(filtrarAuditoria(registros, { tipo: null, q: "192.168" })).toHaveLength(1);
    expect(filtrarAuditoria(registros, { tipo: null, q: "aprobo" })).toHaveLength(1);
    expect(filtrarAuditoria(registros, { tipo: null, q: "modificó la comida" })).toHaveLength(1);
  });
});

describe("resumirAgente", () => {
  it("resume navegador y sistema", () => {
    expect(resumirAgente("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605 Version/17 Mobile Safari/604.1")).toBe(
      "Safari · iOS",
    );
    expect(resumirAgente("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537 Chrome/120 Safari/537")).toBe("Chrome · Windows");
    expect(resumirAgente(null)).toBe("—");
    expect(resumirAgente("curl/8.0")).toBe("curl/8.0");
  });
});
