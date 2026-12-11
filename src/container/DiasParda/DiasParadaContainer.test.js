import { render, screen } from "@testing-library/react";

jest.mock("../../components/Filtros", () => () => <div data-testid="filtros" />);
jest.mock("../../utils/queryAPI/diaParadas", () => ({ getDiasParadas: jest.fn() }));
jest.mock("../../utils/queryAPI/ingenios", () => ({ getIngenios: jest.fn() }));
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
import DiasParadaContainer from "./DiasParadaContainer";
import { getDiasParadas } from "../../utils/queryAPI/diaParadas";
import { getIngenios } from "../../utils/queryAPI/ingenios";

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

beforeEach(() => {
  getIngenios.mockResolvedValue([]);
  getDiasParadas.mockResolvedValue([
    { id: 8, nombre_ingenio: "Concepción", dia: "2025-06-01", motivo: "Mantenimiento", horas_paradas: 4, porcentaje_parada: 10 },
  ]);
});

const renderLista = (permisos) =>
  render(
    <User.Provider value={{ dataUser: { nombre_rol: "Operador", permisos } }}>
      <DiasParadaContainer tokenAuth="token" routeAPI="diaParada" />
    </User.Provider>
  );

test("oculta editar y eliminar si no tiene dias_parada.editar", async () => {
  renderLista(["dias_parada.ver"]);
  expect(await screen.findByText("Concepción")).toBeInTheDocument();
  expect(screen.queryByTitle("Editar")).not.toBeInTheDocument();
  expect(screen.queryByTitle("Eliminar")).not.toBeInTheDocument();
});

test("muestra editar y eliminar con dias_parada.editar", async () => {
  renderLista(["dias_parada.ver", "dias_parada.editar"]);
  expect(await screen.findByText("Concepción")).toBeInTheDocument();
  expect(screen.getByTitle("Editar")).toBeInTheDocument();
  expect(screen.getByTitle("Eliminar")).toBeInTheDocument();
});
