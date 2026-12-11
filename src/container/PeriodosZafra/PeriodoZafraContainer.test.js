import { render, screen } from "@testing-library/react";

jest.mock("../../components/Filtros", () => () => <div data-testid="filtros" />);
jest.mock("../../utils/queryAPI/periodosZafra", () => ({ getPeriodoZafra: jest.fn() }));
jest.mock("../../utils/api", () => ({ api: jest.fn() }));
jest.mock("../../utils/apiExportExcel", () => ({ apiExportExcel: jest.fn() }));
jest.mock("../../helpers/helpers", () => ({
  getDataToken: jest.fn(() => ({ usuario: "consulta" })),
}));
jest.mock("../../context/UserProvider", () => {
  const React = require("react");
  return { User: React.createContext({ dataUser: null }) };
});
jest.mock("react-toastify", () => ({
  toast: { error: jest.fn(), success: jest.fn() },
}));

import { User } from "../../context/UserProvider";
import PeriodoZafraContainer from "./PeriodoZafraContainer";
import { getPeriodoZafra } from "../../utils/queryAPI/periodosZafra";

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});

const fila = { id: 3, nombre_ingenio: "La Florida", anio_zafra: 2025 };

const renderLista = (permisos) =>
  render(
    <User.Provider value={{ dataUser: { nombre_rol: "Operador", permisos } }}>
      <PeriodoZafraContainer tokenAuth="token" routeAPI="periodoZafra" />
    </User.Provider>
  );

test("oculta editar y eliminar si no tiene periodos.editar", async () => {
  getPeriodoZafra.mockResolvedValue([fila]);
  renderLista(["periodos.ver"]);
  expect(await screen.findByText("La Florida")).toBeInTheDocument();
  expect(screen.queryByTitle("Editar")).not.toBeInTheDocument();
  expect(screen.queryByTitle("Eliminar")).not.toBeInTheDocument();
});

test("muestra editar y eliminar con periodos.editar", async () => {
  getPeriodoZafra.mockResolvedValue([fila]);
  renderLista(["periodos.ver", "periodos.editar"]);
  expect(await screen.findByText("La Florida")).toBeInTheDocument();
  expect(screen.getByTitle("Editar")).toBeInTheDocument();
  expect(screen.getByTitle("Eliminar")).toBeInTheDocument();
});
