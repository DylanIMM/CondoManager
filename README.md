# CondoManager

Aplicación web para la gestión integral de condominios, orientada a dos roles principales: **Administrador de Condominio** y **Dueño / Residente**.

---

## Tecnologías Utilizadas

- **React** (`^19.3.1`) — Construcción de interfaces basadas en componentes.
- **TypeScript** (`~6.0.3`) — Tipado estático para mayor seguridad y mantenibilidad.
- **Vite** (`^8.4.0`) — Entorno de desarrollo rápido y empaquetador para producción.
- **React Router DOM** (`^7.18.7`) — Enrutamiento declarativo y protección de rutas por rol.
- **Tailwind CSS** (`^4.3.5`) — Framework de utilidades CSS (integrado con `@tailwindcss/vite`).
- **Lucide React** (`^1.86.0`) — Iconografía vectorial.
- **ESLint** (`^10.15.0`) — Análisis estático y reglas de calidad de código.

---

## Estructura del Proyecto

```text
frontend/
├── public/                 # Archivos públicos estáticos
├── src/
│   ├── assets/             # Imágenes y recursos estáticos
│   ├── components/         # Componentes UI reutilizables
│   │   ├── common/         # PageHeader, StatusBadge, SummaryCard, EmptyState
│   │   ├── feedback/       # Modal, ConfirmDialog
│   │   ├── forms/          # FormField, SelectField, TextareaField, FileUpload
│   │   └── tables/         # DataTable genérica con búsqueda integrada
│   ├── context/            # Estado global (AuthContext)
│   ├── layouts/            # Plantilla principal con barra lateral y cabecera (MainLayout)
│   ├── mocks/              # Datos iniciales simulados (data.ts)
│   ├── pages/              # Vistas agrupadas por módulo
│   │   ├── admin/          # Dashboard del administrador
│   │   ├── alicuotas/      # Tipos de alícuota y asignación de valores
│   │   ├── auth/           # Inicio de sesión
│   │   ├── categorias/     # Categorías de gastos
│   │   ├── comprobantes/   # Visor y gestión de comprobantes
│   │   ├── condominios/    # Gestión de condominios
│   │   ├── dueno/          # Dashboard, unidades, alícuotas y perfil del dueño
│   │   ├── gastos/         # Registro y control de egresos
│   │   ├── pagos/          # Pagos de alícuotas (registro/historial para dueño, ingresos para admin)
│   │   ├── proveedores/    # Directorio de proveedores
│   │   ├── unidades/       # Unidades inmobiliarias
│   │   └── usuarios/       # Gestión de usuarios
│   ├── services/           # Capa de datos y utilidades (mockService.ts)
│   ├── types/              # Interfaces y tipos TypeScript del dominio (domain.ts)
│   ├── App.tsx             # Definición de rutas y control de acceso por rol
│   └── main.tsx            # Punto de entrada de la aplicación
├── index.html
├── package.json
└── vite.config.ts
```

---

## Cómo Iniciar el Proyecto

### Requisitos previos
- **Node.js** (v18 o superior recomendado)
- **npm**

### Instalación y ejecución

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Luego abre la URL que muestra la terminal (por defecto `http://localhost:5173`).

3. **Compilar para producción (incluye verificación de TypeScript):**
   ```bash
   npm run build
   ```

4. **Previsualizar el build de producción:**
   ```bash
   npm run preview
   ```

5. **Ejecutar el linter:**
   ```bash
   npm run lint
   ```

---

## Roles y Funcionalidades Principales

- **Administrador de Condominio (`ADMIN`):**
  - Gestión de condominios, unidades inmobiliarias, tipos de alícuota y asignación de alícuotas.
  - Visualización de pagos realizados por los dueños como ingresos del condominio.
  - Registro y control de gastos, categorías, proveedores y comprobantes.
- **Dueño (`DUENO`):**
  - Consulta de sus unidades y estado de sus alícuotas.
  - Registro de pagos seleccionando la alícuota pendiente y adjuntando comprobante, junto con su historial unificado en **Pagos Alícuotas**.
  - Consulta de comprobantes y perfil.
