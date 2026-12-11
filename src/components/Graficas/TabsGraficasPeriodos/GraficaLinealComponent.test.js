import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("chart.js", () => ({
  Chart: { register: jest.fn() },
  CategoryScale: {},
  LinearScale: {},
  PointElement: {},
  LineElement: {},
  Title: {},
  Tooltip: {},
  Legend: {},
}));

jest.mock("react-chartjs-2", () => {
  const React = require("react");
  return { Line: React.forwardRef(() => <div data-testid="grafico" />) };
});

jest.mock("../../../context/UserProvider", () => {
  const React = require("react");
  return { User: React.createContext({ dataUser: null }) };
});

jest.mock("../../../utils/apiExportExcel", () => ({
  apiExportExcel: jest.fn(),
}));

jest.mock("react-toastify", () => ({
  toast: { error: jest.fn(), success: jest.fn() },
}));

import { User } from "../../../context/UserProvider";
import GraficaLinealComponent from "./GraficaLinealComponent";

const renderGrafica = (permisos) =>
  render(
    <User.Provider value={{ dataUser: { nombre_rol: "Operador", permisos } }}>
      <GraficaLinealComponent titulo="Caña molida" labels={["01-06"]} valores={[10]} />
    </User.Provider>
  );

test("con solo graficas.ver no muestra exportar ni seleccionar", () => {
  renderGrafica(["graficas.ver"]);
  expect(screen.queryByRole("button", { name: "⋮" })).not.toBeInTheDocument();
  expect(screen.queryByTitle("Seleccionar para exportar")).not.toBeInTheDocument();
});

test("con graficas.exportar_grafica muestra Excel e imagen", async () => {
  renderGrafica(["graficas.exportar_grafica"]);
  await userEvent.click(screen.getByRole("button", { name: "⋮" }));
  expect(await screen.findByText(/Exportar Imagen/)).toBeInTheDocument();
  expect(screen.getByText(/Exportar Excel/)).toBeInTheDocument();
  expect(screen.queryByTitle("Seleccionar para exportar")).not.toBeInTheDocument();
});

test("con graficas.exportar_seleccionadas muestra el casillero", () => {
  renderGrafica(["graficas.exportar_seleccionadas"]);
  expect(screen.getByTitle("Seleccionar para exportar")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "⋮" })).not.toBeInTheDocument();
});
