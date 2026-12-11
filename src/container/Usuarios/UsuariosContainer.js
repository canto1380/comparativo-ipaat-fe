import { useEffect, useMemo, useState } from "react";
import { Button, ConfigProvider, Form, Input, Modal, Select, Space, Tag, message } from "antd";
import {
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  IdcardOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { Col, Container, Row } from "react-bootstrap";
import moment from "moment";
import TitlePage from "../../components/TitlePages";
import Filtros from "../../components/Filtros";
import ListHeader from "../../components/ListHeader";
import ListadoDatos from "../../components/ParteDiario/ListadoDatos";
import Spinn from "../../components/Spinner";
import { getIngenios } from "../../utils/queryAPI/ingenios";
import { getRoles } from "../../utils/queryAPI/roles";
import { getTiposDocumento } from "../../utils/queryAPI/tipoDocumento";
import {
  actualizarUsuario,
  blanquearClave,
  crearUsuario,
  deshabilitarUsuario,
  eliminarUsuario,
  getUsuarios,
  habilitarUsuario,
} from "../../utils/queryAPI/usuarios";
import "./usuarios.css";

const SIN_INGENIO = "__sin_ingenio__";

const ingenioAFormulario = (id) => (id == null || id === "" ? SIN_INGENIO : id);

const ingenioAPayload = (id) =>
  id == null || id === "" || id === SIN_INGENIO ? null : id;

const fechaPayload = (valor) => {
  if (!valor) return null;
  const texto = String(valor);
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
  const fecha = moment(texto);
  return fecha.isValid() ? fecha.format("YYYY-MM-DD") : null;
};

const UsuariosContainer = ({ tokenAuth }) => {
  const [usuarios, setUsuarios] = useState(null);
  const [roles, setRoles] = useState([]);
  const [ingenios, setIngenios] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [search, setSearch] = useState(null);
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form] = Form.useForm();
  const [claveFormKey, setClaveFormKey] = useState(0);
  const [credencialLibre, setCredencialLibre] = useState({ usuario: false, clave: false });

  const cargar = async () => {
    const [lista, rolesData, ingeniosData, tiposData] = await Promise.all([
      getUsuarios(tokenAuth),
      getRoles(tokenAuth),
      getIngenios({}),
      getTiposDocumento(tokenAuth),
    ]);
    setUsuarios(lista || []);
    setRoles(rolesData || []);
    setIngenios(ingeniosData || []);
    setTipos(Array.isArray(tiposData) ? tiposData : tiposData?.data || []);
  };

  useEffect(() => {
    if (tokenAuth) cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenAuth]);

  const usuariosFiltrados = useMemo(() => {
    if (!usuarios) return [];
    if (!search) return usuarios;
    const q = String(search).toLowerCase();
    return usuarios.filter((u) =>
      [u.usuario, u.nombre, u.apellido, u.nombre_rol, u.nombre_ingenio]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [usuarios, search]);

  const abrirNuevo = () => {
    setEditando(null);
    setCredencialLibre({ usuario: false, clave: false });
    form.resetFields();
    form.setFieldsValue({ id_ingenio: SIN_INGENIO, usuario: "", clave: "" });
    setAbierto(true);
  };

  const liberarCredencial = (campo) => (event) => {
    event.currentTarget.readOnly = false;
    setCredencialLibre((prev) => (prev[campo] ? prev : { ...prev, [campo]: true }));
  };

  const abrirEdicion = (registro) => {
    setEditando(registro);
    form.setFieldsValue({
      nombre: registro.nombre,
      apellido: registro.apellido,
      email: registro.email,
      fechaNacimiento: fechaPayload(registro.fecha_nacimiento),
      sexo: registro.sexo || undefined,
      idTipoDocumento: registro.id_tipo_documento,
      nroDocumento: registro.numeroDocumento != null ? String(registro.numeroDocumento) : undefined,
      usuario: registro.usuario,
      id_role: registro.id_role,
      id_ingenio: ingenioAFormulario(registro.id_ingenio),
    });
    setAbierto(true);
  };

  const guardar = async (values) => {
    const ficha = {
      nombre: values.nombre,
      apellido: values.apellido,
      email: values.email,
      fechaNacimiento: fechaPayload(values.fechaNacimiento),
      sexo: values.sexo || null,
      idTipoDocumento: values.idTipoDocumento,
      nroDocumento: values.nroDocumento,
      usuario: values.usuario,
      id_role: values.id_role,
      id_ingenio: ingenioAPayload(values.id_ingenio),
    };
    const body = editando ? ficha : { ...ficha, clave: values.clave };
    const res = editando
      ? await actualizarUsuario(editando.id, body, tokenAuth)
      : await crearUsuario(body, tokenAuth);
    if (res.status === 200 || res.status === 201) {
      message.success(editando ? "Usuario actualizado" : "Usuario creado");
      setAbierto(false);
      cargar();
      return;
    }
    message.error(
      res?.response?.data?.message ||
        res?.response?.data?.Mensaje ||
        res?.response?.data?.error ||
        "No se pudo guardar el usuario"
    );
  };

  const blanquear = (values) => {
    const nombre = [editando?.nombre, editando?.apellido].filter(Boolean).join(" ") || editando?.usuario;
    Modal.confirm({
      title: "Blanquear clave",
      content: `Se reemplaza la clave de "${nombre}" y se cierran sus sesiones renovables. Un acceso ya abierto sigue vigente hasta que venza.`,
      okText: "Blanquear",
      cancelText: "Cancelar",
      onOk: async () => {
        const res = await blanquearClave(
          editando.id,
          { claveNueva: values.claveNueva, claveNueva1: values.claveNueva1 },
          tokenAuth
        );
        if (res.status === 200) {
          message.success("Clave blanqueada");
          setClaveFormKey((valor) => valor + 1);
          return;
        }
        message.error(
          res?.response?.data?.message ||
            res?.response?.data?.Mensaje ||
            "No se pudo blanquear la clave"
        );
      },
    });
  };

  const estaActivo = (registro) => registro.activo === true || registro.activo === 1;

  const confirmarDeshabilitar = (registro) => {
    Modal.confirm({
      title: "Deshabilitar usuario",
      content: `¿Deshabilitar a "${registro.usuario}"? No podrá iniciar sesión hasta que se lo habilite.`,
      okText: "Deshabilitar",
      okType: "danger",
      cancelText: "Cancelar",
      onOk: async () => {
        const res = await deshabilitarUsuario(registro.id, tokenAuth);
        if (res.status === 200) {
          message.success("Usuario deshabilitado");
          cargar();
          return;
        }
        message.error(
          res?.response?.data?.message ||
            res?.response?.data?.Mensaje ||
            "No se pudo deshabilitar el usuario"
        );
      },
    });
  };

  const confirmarHabilitar = (registro) => {
    Modal.confirm({
      title: "Habilitar usuario",
      content: `¿Habilitar a "${registro.usuario}"?`,
      okText: "Habilitar",
      cancelText: "Cancelar",
      onOk: async () => {
        const res = await habilitarUsuario(registro.id, tokenAuth);
        if (res.status === 200) {
          message.success("Usuario habilitado");
          cargar();
          return;
        }
        message.error(
          res?.response?.data?.message ||
            res?.response?.data?.Mensaje ||
            "No se pudo habilitar el usuario"
        );
      },
    });
  };

  const confirmarEliminar = (registro) => {
    Modal.confirm({
      title: "Eliminar usuario",
      content: `¿Eliminar permanentemente a "${registro.usuario}"? Esta acción no se puede deshacer.`,
      okText: "Eliminar",
      okType: "danger",
      cancelText: "Cancelar",
      onOk: async () => {
        const res = await eliminarUsuario(registro.id, tokenAuth);
        if (res.status === 200) {
          message.success("Usuario eliminado");
          cargar();
          return;
        }
        message.error(
          res?.response?.data?.message ||
            res?.response?.data?.Mensaje ||
            "No se pudo eliminar el usuario"
        );
      },
    });
  };

  const columnsData = [
    {
      key: "usuario",
      title: "Usuario",
      dataIndex: "usuario",
      sorter: (a, b) => String(a.usuario || "").localeCompare(String(b.usuario || ""), "es"),
    },
    {
      key: "nombre",
      title: "Nombre",
      dataIndex: "nombre",
      sorter: (a, b) => String(a.nombre || "").localeCompare(String(b.nombre || ""), "es"),
    },
    {
      key: "apellido",
      title: "Apellido",
      dataIndex: "apellido",
      sorter: (a, b) => String(a.apellido || "").localeCompare(String(b.apellido || ""), "es"),
    },
    {
      key: "nombre_rol",
      title: "Rol",
      dataIndex: "nombre_rol",
      sorter: (a, b) => String(a.nombre_rol || "").localeCompare(String(b.nombre_rol || ""), "es"),
    },
    {
      key: "nombre_ingenio",
      title: "Ingenio",
      dataIndex: "nombre_ingenio",
      sorter: (a, b) => String(a.nombre_ingenio || "").localeCompare(String(b.nombre_ingenio || ""), "es"),
      render: (valor) => valor || "Todos",
    },
    {
      key: "activo",
      title: "Estado",
      dataIndex: "activo",
      sorter: (a, b) => Number(estaActivo(a)) - Number(estaActivo(b)),
      render: (_, registro) =>
        estaActivo(registro) ? (
          <Tag color="success">Activo</Tag>
        ) : (
          <Tag color="default">Deshabilitado</Tag>
        ),
    },
    {
      key: "actions",
      title: "Acciones",
      align: "right",
      className: "acciones-columna",
      render: (_, record) => (
        <Space size="small" className="d-flex justify-content-end">
          <Button
            className="bg-secondary btn-edit"
            style={{ color: "white" }}
            icon={<EditOutlined />}
            title="Editar"
            onClick={() => abrirEdicion(record)}
          />
          {estaActivo(record) ? (
            <Button
              className="bg-warning"
              style={{ color: "white" }}
              icon={<StopOutlined />}
              title="Deshabilitar"
              onClick={() => confirmarDeshabilitar(record)}
            />
          ) : (
            <Button
              className="bg-success"
              style={{ color: "white" }}
              icon={<CheckCircleOutlined />}
              title="Habilitar"
              onClick={() => confirmarHabilitar(record)}
            />
          )}
          <Button
            className="bg-danger"
            type="primary"
            icon={<DeleteOutlined />}
            title="Eliminar"
            onClick={() => confirmarEliminar(record)}
          />
        </Space>
      ),
    },
  ];

  return (
    <Container fluid>
      <TitlePage titlePage="Usuarios" />
      <hr className="menu-divider" />
      {usuarios === null ? (
        <div className="d-flex justify-content-center align-items-center text-center">
          <Spinn type="data" />
        </div>
      ) : (
        <>
          <Filtros
            setSearch={setSearch}
            bandFilterSearch={true}
            placeHolderSearch="Usuario, nombre, rol..."
          />
          <ListHeader title="Usuarios" btnOnClick={abrirNuevo} />
          <div className="menu-table-wrap">
            <ListadoDatos columns={columnsData} scroll={30} data={usuariosFiltrados} />
          </div>
        </>
      )}
      <ConfigProvider theme={{ token: { colorPrimary: "#011a4b", borderRadius: 8 } }}>
      <Modal
        className="usuario-modal"
        title={
          <div>
            <p className="usuario-modal-kicker">{editando ? "Ficha de acceso" : "Alta de usuario"}</p>
            <h2 className="usuario-modal-titulo">{editando ? "Editar usuario" : "Nuevo usuario"}</h2>
          </div>
        }
        open={abierto}
        onCancel={() => setAbierto(false)}
        onOk={() => form.submit()}
        okText="Guardar"
        cancelText="Cancelar"
        destroyOnClose
        width={860}
        centered
        style={{ maxWidth: "calc(100vw - 24px)" }}
      >
        <Form form={form} layout="vertical" size="small" colon={false} onFinish={guardar} requiredMark autoComplete="off">
          {!editando && (
            <div className="usuario-autofill-trampa" aria-hidden="true">
              <input type="text" tabIndex={-1} autoComplete="username" defaultValue="" />
              <input type="password" tabIndex={-1} autoComplete="current-password" defaultValue="" />
            </div>
          )}
          <Row className="g-2">
            <Col xs={12} lg={7}>
              <section className="usuario-seccion">
                <div className="usuario-seccion-head">
                  <span className="usuario-seccion-icono">
                    <IdcardOutlined />
                  </span>
                  <h3 className="usuario-seccion-titulo">Identidad</h3>
                </div>
                <Row className="g-2">
                  <Col xs={12} sm={6}>
                    <Form.Item name="nombre" label="Nombre" rules={[{ required: true, message: "Debe ingresar un nombre" }]}>
                      <Input />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Form.Item name="apellido" label="Apellido" rules={[{ required: true, message: "Debe ingresar un apellido" }]}>
                      <Input />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Form.Item
                      name="email"
                      label="Email"
                      rules={[
                        { required: true, message: "Debe ingresar un email" },
                        { type: "email", message: "Ingrese un email válido" },
                      ]}
                    >
                      <Input />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Form.Item
                      name="fechaNacimiento"
                      label="Fecha de nacimiento"
                      rules={[{ required: true, message: "Debe ingresar la fecha de nacimiento" }]}
                    >
                      <Input type="date" />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={4}>
                    <Form.Item name="sexo" label="Sexo">
                      <Select
                        allowClear
                        placeholder="—"
                        options={[
                          { value: "M", label: "M" },
                          { value: "F", label: "F" },
                          { value: "X", label: "X" },
                        ]}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={4}>
                    <Form.Item
                      name="idTipoDocumento"
                      label="Documento"
                      rules={[{ required: true, message: "Debe indicar el tipo de documento" }]}
                    >
                      <Select
                        placeholder="Tipo"
                        options={tipos.map((tipo) => ({ value: tipo.id, label: tipo.tipo_documento }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={4}>
                    <Form.Item
                      name="nroDocumento"
                      label="Número"
                      rules={[
                        { required: true, message: "Debe ingresar el número de documento" },
                        { pattern: /^\d+$/, message: "El número de documento debe ser numérico" },
                      ]}
                    >
                      <Input />
                    </Form.Item>
                  </Col>
                </Row>
              </section>
            </Col>
            <Col xs={12} lg={5}>
              <section className="usuario-seccion">
                <div className="usuario-seccion-head">
                  <span className="usuario-seccion-icono">
                    <SafetyCertificateOutlined />
                  </span>
                  <h3 className="usuario-seccion-titulo">Acceso</h3>
                </div>
                <Form.Item name="usuario" label="Usuario" rules={[{ required: true, message: "Debe ingresar un usuario" }]}>
                  <Input
                    className="usuario-credencial"
                    autoComplete={editando ? "off" : "new-password"}
                    readOnly={!editando && !credencialLibre.usuario}
                    onFocus={editando ? undefined : liberarCredencial("usuario")}
                    onMouseDown={editando ? undefined : liberarCredencial("usuario")}
                  />
                </Form.Item>
                <Form.Item name="id_role" label="Rol" rules={[{ required: true, message: "Debe indicar el rol" }]}>
                  <Select options={roles.map((rol) => ({ value: rol.id, label: rol.nombre_rol }))} />
                </Form.Item>
                <Form.Item
                  name="id_ingenio"
                  label="Ingenio"
                  extra="Sin ingenio: no queda asignado a ninguno."
                >
                  <Select
                    allowClear
                    placeholder="Sin ingenio"
                    options={[
                      { value: SIN_INGENIO, label: "Sin ingenio" },
                      ...ingenios.map((ingenio) => ({ value: ingenio.id, label: ingenio.nombre_ingenio })),
                    ]}
                  />
                </Form.Item>
                {!editando && (
                  <Form.Item
                    name="clave"
                    label="Clave"
                    rules={[
                      { required: true, message: "Debe ingresar una clave" },
                      { min: 6, message: "Mínimo 6 caracteres" },
                    ]}
                  >
                    <Input.Password
                      className="usuario-credencial"
                      autoComplete="new-password"
                      readOnly={!credencialLibre.clave}
                      onFocus={liberarCredencial("clave")}
                      onMouseDown={liberarCredencial("clave")}
                    />
                  </Form.Item>
                )}
              </section>
            </Col>
          </Row>
        </Form>
        {editando && (
          <Form key={`${editando.id}-${claveFormKey}`} layout="vertical" size="small" colon={false} onFinish={blanquear}>
            <section className="usuario-seccion usuario-clave">
              <div className="usuario-seccion-head">
                <span className="usuario-seccion-icono">
                  <KeyOutlined />
                </span>
                <h3 className="usuario-seccion-titulo">Clave</h3>
                <span className="usuario-seccion-nota">Reemplaza la clave y cierra las sesiones renovables.</span>
              </div>
              <Row className="g-2">
                <Col xs={12} md={4}>
                  <Form.Item
                    name="claveNueva"
                    label="Nueva clave"
                    rules={[
                      { required: true, message: "Debe ingresar una clave nueva" },
                      { min: 6, message: "Mínimo 6 caracteres" },
                    ]}
                  >
                    <Input.Password />
                  </Form.Item>
                </Col>
                <Col xs={12} md={4}>
                  <Form.Item
                    name="claveNueva1"
                    label="Repetir nueva clave"
                    dependencies={["claveNueva"]}
                    rules={[
                      { required: true, message: "Debe repetir la clave" },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue("claveNueva") === value) return Promise.resolve();
                          return Promise.reject(new Error("Las claves no coinciden"));
                        },
                      }),
                    ]}
                  >
                    <Input.Password />
                  </Form.Item>
                </Col>
                <Col xs={12} md={4}>
                  <Form.Item label={<span className="usuario-label-vacio">Acción</span>}>
                    <Button htmlType="submit" block>
                      Blanquear clave
                    </Button>
                  </Form.Item>
                </Col>
              </Row>
            </section>
          </Form>
        )}
      </Modal>
      </ConfigProvider>
    </Container>
  );
};

export default UsuariosContainer;
