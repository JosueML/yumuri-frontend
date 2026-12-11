import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ReservaAfectada } from "@/lib/api/tipos";
import { DialogoDecisionesPrecio } from "./dialogo-decisiones-precio";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const afectadas: ReservaAfectada[] = [
  {
    reservacionId: 12,
    nombreIglesia: "Iglesia Bautista",
    fechaInicio: "2027-01-10",
    fechaFin: "2027-01-13",
    estado: "A",
    preciosEnReserva: [3],
    precioNuevo: 4,
  },
  {
    reservacionId: 15,
    nombreIglesia: "Iglesia Metodista",
    fechaInicio: "2027-02-01",
    fechaFin: "2027-02-03",
    estado: "P",
    preciosEnReserva: [3, 2.5],
    precioNuevo: 4,
  },
];

function montar(extra: Partial<React.ComponentProps<typeof DialogoDecisionesPrecio>> = {}) {
  const onConfirmar = vi.fn();
  const onCancelar = vi.fn();
  render(
    <DialogoDecisionesPrecio
      abierto
      elemento="D1 · Desayuno"
      precioAnterior={3}
      precioNuevo={4}
      afectadas={afectadas}
      onConfirmar={onConfirmar}
      onCancelar={onCancelar}
      {...extra}
    />,
  );
  return { onConfirmar, onCancelar, usuario: userEvent.setup() };
}

const boton = () => screen.getByRole("button", { name: "Guardar con estas decisiones" });
const grupo = (nombre: string | RegExp) => screen.getByRole("radiogroup", { name: nombre });

describe("DialogoDecisionesPrecio", () => {
  it("muestra cada reserva afectada con su precio y no deja guardar sin decidir", () => {
    montar();
    expect(screen.getByText(/pasa de/)).toHaveTextContent("D1 · Desayuno pasa de $3.00 a $4.00");
    expect(screen.getByText(/en la reserva: \$3\.00 y \$2\.50/)).toBeInTheDocument();
    expect(grupo("Reserva #12 Iglesia Bautista")).toBeInTheDocument();
    expect(boton()).toBeDisabled();
    expect(screen.getByText("Falta decidir 2 reservas.")).toBeInTheDocument();
  });

  it("decide reserva por reserva y envía una decisión por cada una", async () => {
    const { onConfirmar, usuario } = montar();
    await usuario.click(within(grupo(/#12/)).getByRole("radio", { name: "Precio nuevo" }));
    expect(boton()).toBeDisabled();
    await usuario.click(within(grupo(/#15/)).getByRole("radio", { name: "Mantener anterior" }));
    expect(screen.getByText("1 con precio nuevo · 1 mantiene el anterior")).toBeInTheDocument();
    // Con opciones distintas, "aplicar a todas" no tiene ninguna marcada.
    expect(within(grupo("Aplicar a todas")).getByRole("radio", { name: "Precio nuevo" })).not.toBeChecked();

    await usuario.click(boton());
    expect(onConfirmar).toHaveBeenCalledWith(
      {
        decisionesPrecio: [
          { reservacionId: 12, precio: "nuevo" },
          { reservacionId: 15, precio: "anterior" },
        ],
      },
      { 12: "nuevo", 15: "anterior" },
    );
  });

  it("aplicar a todas marca todas las reservas y se puede ajustar después", async () => {
    const { onConfirmar, usuario } = montar();
    await usuario.click(within(grupo("Aplicar a todas")).getByRole("radio", { name: "Mantener anterior" }));
    expect(within(grupo(/#12/)).getByRole("radio", { name: "Mantener anterior" })).toBeChecked();
    expect(within(grupo(/#15/)).getByRole("radio", { name: "Mantener anterior" })).toBeChecked();
    expect(boton()).toBeEnabled();

    await usuario.click(within(grupo(/#15/)).getByRole("radio", { name: "Precio nuevo" }));
    await usuario.click(boton());
    expect(onConfirmar.mock.calls[0][0].decisionesPrecio).toEqual([
      { reservacionId: 12, precio: "anterior" },
      { reservacionId: 15, precio: "nuevo" },
    ]);
  });

  it("al reabrirse conserva las decisiones previas y muestra el aviso y los errores", () => {
    montar({ decisionesPrevias: { 12: "nuevo" }, aviso: "Cambiaron las reservas afectadas", errores: ["Fallo de la API"] });
    expect(within(grupo(/#12/)).getByRole("radio", { name: "Precio nuevo" })).toBeChecked();
    expect(screen.getByText("Falta decidir 1 reserva.")).toBeInTheDocument();
    expect(screen.getByText("Cambiaron las reservas afectadas")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Fallo de la API");
  });

  it("volver al formulario cancela sin guardar", async () => {
    const { onCancelar, onConfirmar, usuario } = montar();
    await usuario.click(screen.getByRole("button", { name: "Volver al formulario" }));
    expect(onCancelar).toHaveBeenCalled();
    expect(onConfirmar).not.toHaveBeenCalled();
  });
});
