import { render, screen } from "@testing-library/react";

jest.mock("../../components/Filtros", () => () => <div data-testid="filtros" />);
jest.mock("../../utils/queryAPI/dataComparativa", () => ({ getDataComparativa: jest.fn() }));
jest.mock("../../utils/api", () => ({ api: jest.fn() }));
jest.mock("../../context/UserProvider", () => {
  const React = require("react");
  return { User: React.createContext({ dataUser: null }) };
});

import { User } from "../../context/UserProvider";
import DataComparativaContainer from "./DataComparativaContainer";
import { getDataComparativa } from "../../utils/queryAPI/dataComparativa";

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

const fila = {
  id_anio_zafra: 1,
  id_region_ingenios: 2,
  anio_zafra: 2025,
  nombre_region: "Sur",
  CMB_DDJJ: 100,
  estimacion_EEAOC: 90,
};

const renderLista = (permisos) =>
  render(
    <User.Provider value={{ dataUser: { nombre_rol: "Operador", permisos } }}>
      <DataComparativaContainer tokenAuth="token" routeAPI="dataComparativa" />
    </User.Provider>
  );

test("oculta editar y eliminar si no tiene datos_comparativos.editar", async () => {
  getDataComparativa.mockResolvedValue([fila]);
  renderLista(["datos_comparativos.ver"]);
  expect(await screen.findByText("Sur")).toBeInTheDocument();
  expect(screen.queryByTitle("Editar")).not.toBeInTheDocument();
  expect(screen.queryByTitle("Eliminar")).not.toBeInTheDocument();
});

test("muestra editar y eliminar con datos_comparativos.editar", async () => {
  getDataComparativa.mockResolvedValue([fila]);
  renderLista(["datos_comparativos.ver", "datos_comparativos.editar"]);
  expect(await screen.findByText("Sur")).toBeInTheDocument();
  expect(screen.getByTitle("Editar")).toBeInTheDocument();
  expect(screen.getByTitle("Eliminar")).toBeInTheDocument();
});
