import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { message } from "antd";

jest.mock("../../utils/api", () => ({
  api: jest.fn(),
}));

import { api } from "../../utils/api";
import FormAddEditUsuarios from "./FormAddEdit";

const token = "token-test";
const usuario = {
  id: 7,
  nombre: "Ana",
  apellido: "Perez",
  email: "ana@example.com",
};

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
});

test("guarda nombre, apellido y email del perfil", async () => {
  api.mockResolvedValue({ status: 200, data: { ...usuario, nombre: "Ana María" } });
  render(
    <FormAddEditUsuarios tokenAuth={token} routerAPI="usuarios" dataRegisterEdit={usuario} />
  );

  await userEvent.click(screen.getByRole("button", { name: "Editar" }));
  const nombre = screen.getByLabelText("Nombre");
  await userEvent.clear(nombre);
  await userEvent.type(nombre, "Ana María");
  await userEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

  await waitFor(() => {
    expect(api).toHaveBeenCalledWith(
      "PATCH",
      "usuarios/7",
      { nombre: "Ana María", apellido: "Perez", email: "ana@example.com" },
      token
    );
  });
  expect(message.success).toHaveBeenCalledWith("Datos actualizados");
});

test("muestra el mensaje del servidor y no avisa éxito si el guardado falla", async () => {
  api.mockResolvedValue({
    response: { status: 400, data: { message: "Ingrese un email válido" } },
  });
  render(
    <FormAddEditUsuarios tokenAuth={token} routerAPI="usuarios" dataRegisterEdit={usuario} />
  );

  await userEvent.click(screen.getByRole("button", { name: "Editar" }));
  await userEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

  expect(await screen.findByText(/Ingrese un email válido/)).toBeInTheDocument();
  expect(message.success).not.toHaveBeenCalled();
});
