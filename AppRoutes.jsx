/**
 * ==============================================================================
 * ⚡ ENRUTAMIENTO DEL CLIENTE CON DIVISIÓN DE CÓDIGO (React Router v6)
 * 📐 Diseñado por: Ingeniero en Computación (Portafolio de Prueba Técnica)
 * ==============================================================================
 * Este archivo implementa el enrutamiento declarativo del lado del cliente.
 * Optimiza drásticamente el tiempo de carga inicial de la aplicación (LCP) al aplicar
 * "code-splitting" (división de código) mediante React.lazy() y Suspense,
 * descargando solo los bundles JS estrictamente requeridos para la vista actual.
 * ==============================================================================
 */

import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// 🔌 CONTEXTO DE AUTENTICACIÓN SIMULADO (Simula el proveedor global AuthContext)
// En producción, esto proviene de un custom hook 'useAuth' conectado a la API de cookies seguras.
const useAuth = () => {
    // Lectura hipotética de estado global de usuario
    const userJson = localStorage.getItem('user');
    const user = userJson ? JSON.parse(userJson) : null;
    return {
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin'
    };
};

// ==============================================================================
// 📦 CARGA PEREZOSA (Lazy Loading) DE COMPONENTES DE PÁGINAS
// Los módulos pesados como el checkout o el panel de administración
// solo serán descargados si el usuario navega a sus respectivas URLs.
// ==============================================================================
const Home = lazy(() => import('./pages/Home'));
const Catalog = lazy(() => import('./pages/Catalog'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Login = lazy(() => import('./pages/Login'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const NotFound = lazy(() => import('./pages/NotFound'));

// ==============================================================================
// 💀 ESQUELETO DE CARGA (Loading Skeleton Component)
// Mostrado por <Suspense> en el milisegundo en que el bundle es descargado desde el CDN.
// Evita el parpadeo de pantalla y mejora radicalmente la percepción de velocidad (CLS).
// ==============================================================================
const PageLoaderSkeleton = () => (
    <div style={skeletonStyles.container}>
        <div style={skeletonStyles.header}></div>
        <div style={skeletonStyles.content}>
            <div style={skeletonStyles.title}></div>
            <div style={skeletonStyles.textLine}></div>
            <div style={skeletonStyles.textLine}></div>
            <div style={skeletonStyles.cardsGrid}>
                <div style={skeletonStyles.card}></div>
                <div style={skeletonStyles.card}></div>
                <div style={skeletonStyles.card}></div>
            </div>
        </div>
    </div>
);

// ==============================================================================
// 🔒 ROUTE WRAPPERS: PROTECCIÓN DE RUTAS (RBAC & Autenticación)
// ==============================================================================

/**
 * Filtro de rutas para usuarios no autenticados.
 * Si el usuario no ha iniciado sesión, lo redirige al Login guardando la ruta previa.
 */
const ProtectedRoute = ({ children }) => {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? children : <Navigate to="/login" replace />;
};

/**
 * Filtro de rutas exclusivas para roles administrativos.
 */
const AdminRoute = ({ children }) => {
    const { isAuthenticated, isAdmin } = useAuth();
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    return isAdmin ? children : <Navigate to="/" replace />; // Redirige a inicio si no es admin
};

/**
 * Filtro de rutas públicas (ej. Login). Redirige a Inicio si el usuario ya está autenticado.
 */
const PublicOnlyRoute = ({ children }) => {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? <Navigate to="/" replace /> : children;
};

// ==============================================================================
// 🚦 CONFIGURACIÓN DE RUTAS DE LA TIENDA ONLINE
// ==============================================================================
const AppRoutes = () => {
    return (
        <BrowserRouter>
            {/* Suspense intercepta las cargas dinámicas e inyecta el esqueleto animado */}
            <Suspense fallback={<PageLoaderSkeleton />}>
                <Routes>
                    {/* 🌐 Rutas Públicas de Libre Navegación */}
                    <Route path="/" element={<Home />} />
                    <Route path="/catalog" element={<Catalog />} />
                    <Route path="/product/:id" element={<ProductDetails />} />
                    <Route path="/cart" element={<Cart />} />

                    {/* 🔐 Rutas Públicas Exclusivas (Restringidas si ya se inició sesión) */}
                    <Route path="/login" element={
                        <PublicOnlyRoute>
                            <Login />
                        </PublicOnlyRoute>
                    } />

                    {/* 🔒 Rutas Privadas Protegidas (Requieren Login) */}
                    <Route path="/checkout" element={
                        <ProtectedRoute>
                            <Checkout />
                        </ProtectedRoute>
                    } />

                    {/* 🛡️ Rutas Administrativas Protegidas (Requieren Rol 'admin') */}
                    <Route path="/admin/*" element={
                        <AdminRoute>
                            <AdminDashboard />
                        </AdminRoute>
                    } />

                    {/* 🚫 Capturador de Rutas Inexistentes (HTTP 404) */}
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
};

// ==============================================================================
// 🎨 DISEÑO DE ESQUELETO DE CARGA EN VANILLA CSS-IN-JS (Premium Glow Effect)
// ==============================================================================
const skeletonStyles = {
    container: {
        width: '100vw',
        height: '100vh',
        backgroundColor: '#fafafa',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'sans-serif',
        overflow: 'hidden'
    },
    header: {
        width: '100%',
        height: '70px',
        backgroundColor: '#eaeaea',
        animation: 'pulse 1.5s infinite ease-in-out'
    },
    content: {
        flex: 1,
        padding: '40px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
    },
    title: {
        width: '300px',
        height: '35px',
        backgroundColor: '#eaeaea',
        borderRadius: '6px',
        marginBottom: '20px',
        animation: 'pulse 1.5s infinite ease-in-out'
    },
    textLine: {
        width: '60%',
        maxWidth: '600px',
        height: '15px',
        backgroundColor: '#f0f0f0',
        borderRadius: '4px',
        marginBottom: '10px',
        animation: 'pulse 1.5s infinite'
    },
    cardsGrid: {
        marginTop: '40px',
        display: 'flex',
        gap: '20px',
        width: '100%',
        maxWidth: '1000px',
        justifyContent: 'center'
    },
    card: {
        width: '280px',
        height: '350px',
        backgroundColor: '#eaeaea',
        borderRadius: '12px',
        animation: 'pulse 1.5s infinite ease-in-out'
    }
};

// Insertar dinámicamente animaciones clave CSS para lograr el efecto "pulsante" premium
const styleElement = document.createElement('style');
styleElement.textContent = `
    @keyframes pulse {
        0% { opacity: 0.6; }
        50% { opacity: 1; }
        100% { opacity: 0.6; }
    }
`;
if (typeof document !== 'undefined') {
    document.head.appendChild(styleElement);
}

export default AppRoutes;
