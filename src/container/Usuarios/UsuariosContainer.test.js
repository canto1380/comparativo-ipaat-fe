import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("../../utils/api", () => ({
  api: jest.fn(),
  apiParams: jest.fn(),
}));

jest.mock("../../components/Filtros", () => () => <div data-testid="filtros" />);

jest.mock("../../utils/queryAPI/usuarios", () => ({
  getUsuarios: jest.fn(),
  crearUsuario: jest.fn(),
  actualizarUsuario: jest.fn(),
  deshabilitarUsuario: jest.fn(),
  habilitarUsuario: jest.fn(),
  eliminarUsuario: jest.fn(),
  blanquearClave: jest.fn(),
}));

jest.mock("../../utils/queryAPI/roles", () => ({
  getRoles: jest.fn(),
}));

jest.mock("../../utils/queryAPI/ingenios", () => ({
  getIngenios: jest.fn(),
}));

jest.mock("../../utils/queryAPI/tipoDocumento", () => ({
  getTiposDocumento: jest.fn(),
}));


import { message, Modal } from "antd";
import UsuariosContainer from "./UsuariosContainer";
import {
  actualizarUsuario,
  blanquearClave,
  deshabilitarUsuario,
  eliminarUsuario,
  getUsuarios,
  habilitarUsuario,
} from "../../utils/queryAPI/usuarios";
import { getRoles } from "../../utils/queryAPI/roles";
import { getIngenios } from "../../utils/queryAPI/ingenios";
import { getTiposDocumento } from "../../utils/queryAPI/tipoDocumento";

const token = "token-test";


const usuariosMock = [
  {
    id: 1,
    usuario: "activo1",
    nombre: "Ana",
    apellido: "Perez",
    email: "ana@example.com",
    fecha_nacimiento: "1990-01-15",
    sexo: "F",
    id_tipo_documento: 1,
    numeroDocumento: "30111222",
    tipo_documento: "DNI",
    nombre_rol: "Operador",
    nombre_ingenio: "Aguilares",
    id_role: 2,
    id_ingenio: 1,
    activo: 1,
  },
  {
    id: 2,
    usuario: "inactivo2",
    nombre: "Luis",
    apellido: "Gomez",
    nombre_rol: "Consulta",
    nombre_ingenio: null,
    id_role: 3,
    id_ingenio: null,
    activo: 0,
  },
];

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
  jest.clearAllMocks();
  jest.spyOn(message, "success").mockImplementation(() => {});
  jest.spyOn(message, "error").mockImplementation(() => {});
  getUsuarios.mockResolvedValue(usuariosMock);
  getRoles.mockResolvedValue([{ id: 2, nombre_rol: "Operador" }]);
  getIngenios.mockResolvedValue([{ id: 1, nombre_ingenio: "Aguilares" }]);
  getTiposDocumento.mockResolvedValue([{ id: 1, tipo_documento: "DNI" }]);
  deshabilitarUsuario.mockResolvedValue({ status: 200 });
  habilitarUsuario.mockResolvedValue({ status: 200 });
  eliminarUsuario.mockResolvedValue({ status: 200 });
  actualizarUsuario.mockResolvedValue({ status: 200 });
  blanquearClave.mockResolvedValue({ status: 200 });
});

afterEach(() => {
  Modal.destroyAll();
});


const renderContainer = () => render(<UsuariosContainer tokenAuth={token} />);

test("lista usuarios y muestra estados Activo y Deshabilitado", async () => {
  renderContainer();
  expect(await screen.findByText("activo1")).toBeInTheDocument();
  expect(screen.getByText("inactivo2")).toBeInTheDocument();
  expect(screen.getByText("Activo")).toBeInTheDocument();
  expect(screen.getByText("Deshabilitado")).toBeInTheDocument();
  expect(getUsuarios).toHaveBeenCalledWith(token);
});

test("abre modal de edición al pulsar Editar", async () => {
  renderContainer();
  await screen.findByText("activo1");

  const fila = screen.getByText("activo1").closest("tr");
  await userEvent.click(within(fila).getByTitle("Editar"));

  expect(await screen.findByText("Editar usuario")).toBeInTheDocument();
  expect(screen.getByDisplayValue("activo1")).toBeInTheDocument();
  expect(screen.getByDisplayValue("Ana")).toBeInTheDocument();
  expect(screen.getByDisplayValue("ana@example.com")).toBeInTheDocument();
  expect(screen.getByDisplayValue("30111222")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Blanquear clave" })).toBeInTheDocument();
});

test("guarda la ficha completa al editar", async () => {
  renderContainer();
  await screen.findByText("activo1");

  const fila = screen.getByText("activo1").closest("tr");
  await userEvent.click(within(fila).getByTitle("Editar"));
  await screen.findByDisplayValue("Ana");

  await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

  await waitFor(() => {
    expect(actualizarUsuario).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        usuario: "activo1",
        nombre: "Ana",
        apellido: "Perez",
        email: "ana@example.com",
        fechaNacimiento: "1990-01-15",
        sexo: "F",
        idTipoDocumento: 1,
        nroDocumento: "30111222",
        id_role: 2,
        id_ingenio: 1,
      }),
      token
    );
  });
});

test("blanquea la clave sin pedir la clave actual", async () => {
  renderContainer();
  await screen.findByText("activo1");

  const fila = screen.getByText("activo1").closest("tr");
  await userEvent.click(within(fila).getByTitle("Editar"));
  await screen.findByRole("button", { name: "Blanquear clave" });

  fireEvent.change(screen.getByLabelText("Nueva clave"), { target: { value: "secret1" } });
  fireEvent.change(screen.getByLabelText("Repetir nueva clave"), { target: { value: "secret1" } });
  fireEvent.click(screen.getByRole("button", { name: "Blanquear clave" }));

  expect(await screen.findByText(/Se reemplaza la clave de "Ana Perez"/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Blanquear" }));

  await waitFor(() => {
    expect(blanquearClave).toHaveBeenCalledWith(
      1,
      { claveNueva: "secret1", claveNueva1: "secret1" },
      token
    );
  });
});

test("confirma deshabilitar y llama deshabilitarUsuario", async () => {
  renderContainer();
  await screen.findByText("activo1");

  const fila = screen.getByText("activo1").closest("tr");
  await userEvent.click(within(fila).getByTitle("Deshabilitar"));

  expect(await screen.findByText("Deshabilitar usuario")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Deshabilitar" }));

  await waitFor(() => {
    expect(deshabilitarUsuario).toHaveBeenCalledWith(1, token);
  });
});

test("confirma habilitar y llama habilitarUsuario", async () => {
  renderContainer();
  await screen.findByText("inactivo2");

  const fila = screen.getByText("inactivo2").closest("tr");
  await userEvent.click(within(fila).getByTitle("Habilitar"));

  expect(await screen.findByText("Habilitar usuario")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Habilitar" }));

  await waitFor(() => {
    expect(habilitarUsuario).toHaveBeenCalledWith(2, token);
  });
});

test("permite dejar el usuario sin ingenio", async () => {
  renderContainer();
  await screen.findByText("activo1");

  const fila = screen.getByText("activo1").closest("tr");
  await userEvent.click(within(fila).getByTitle("Editar"));
  await screen.findByDisplayValue("Ana");

  const dialog = screen.getByRole("dialog", { name: /Editar usuario/ });
  fireEvent.mouseDown(within(dialog).getByLabelText("Ingenio"));
  fireEvent.click(await screen.findByTitle("Sin ingenio"));
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

  await waitFor(() => {
    expect(actualizarUsuario).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ id_ingenio: null }),
      token
    );
  });
});

test("el alta empieza con usuario y clave vacíos", async () => {
  renderContainer();
  await screen.findByText("activo1");

  await userEvent.click(screen.getByRole("button", { name: "Agregar" }));

  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByRole("heading", { name: "Nuevo usuario" })).toBeInTheDocument();
  const usuario = within(dialog).getByLabelText("Usuario");
  const clave = within(dialog).getByLabelText("Clave");
  expect(usuario).toHaveValue("");
  expect(clave).toHaveValue("");
  expect(usuario).toHaveAttribute("autocomplete", "new-password");
  expect(clave).toHaveAttribute("autocomplete", "new-password");
  expect(usuario).toHaveAttribute("readonly");
  expect(clave).toHaveAttribute("readonly");

  await userEvent.click(usuario);
  await userEvent.type(usuario, "nuevo.user");
  await userEvent.click(clave);
  await userEvent.type(clave, "clave99");

  expect(usuario).toHaveValue("nuevo.user");
  expect(clave).toHaveValue("clave99");
  expect(usuario).not.toHaveAttribute("readonly");
  expect(clave).not.toHaveAttribute("readonly");
});

test("confirma eliminar y llama eliminarUsuario", async () => {
  renderContainer();
  await screen.findByText("activo1");

  const fila = screen.getByText("activo1").closest("tr");
  await userEvent.click(within(fila).getByTitle("Eliminar"));

  expect(await screen.findByText("Eliminar usuario")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Eliminar" }));

  await waitFor(() => {
    expect(eliminarUsuario).toHaveBeenCalledWith(1, token);
  });
});
