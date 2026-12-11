import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccesosIglesias } from "./accesos-iglesias";

const SOLICITAR = { href: "/solicitar", texto: "Solicitar reserva" } as const;
const DISPONIBILIDAD = { href: "/disponibilidad", texto: "Disponibilidad" } as const;

describe("AccesosIglesias", () => {
  it("enlaza a la solicitud y a la disponibilidad", () => {
    render(<AccesosIglesias accesos={[SOLICITAR, DISPONIBILIDAD]} />);
    expect(screen.getByRole("link", { name: "¿Eres de una iglesia? Solicita una reserva" })).toHaveAttribute("href", "/solicitar");
    expect(screen.getByRole("link", { name: "Ver fechas disponibles" })).toHaveAttribute("href", "/disponibilidad");
  });

  it("solo muestra los accesos activos", () => {
    render(<AccesosIglesias accesos={[DISPONIBILIDAD]} />);
    expect(screen.queryByRole("link", { name: /Solicita una reserva/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Ver fechas disponibles" })).toBeInTheDocument();
  });

  it("no pinta nada sin accesos", () => {
    const { container } = render(<AccesosIglesias accesos={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
