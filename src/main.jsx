import React, { Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Link, Routes, Route } from 'react-router-dom'
import './styles/fonts.css'
import './styles/main.css'
import { CartProvider } from './context/cart'
import Layout from './layouts/Layout'
import Home from './pages/Home'

const Shop = lazy(() => import('./pages/Shop'))
const Detail = lazy(() => import('./pages/Detail'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Contact = lazy(() => import('./pages/Contact'))
const Router = import.meta.env.MODE === 'pages' ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <CartProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route
              path="shop"
              element={
                <Suspense fallback={<div className="route-pending" role="status" aria-label="লোড হচ্ছে" />}>
                  <Shop />
                </Suspense>
              }
            />
            <Route
              path="product/:id"
              element={
                <Suspense fallback={<div className="route-pending" role="status" aria-label="লোড হচ্ছে" />}>
                  <Detail />
                </Suspense>
              }
            />
            <Route
              path="cart"
              element={
                <Suspense fallback={<div className="route-pending" role="status" aria-label="লোড হচ্ছে" />}>
                  <Cart />
                </Suspense>
              }
            />
            <Route
              path="checkout"
              element={
                <Suspense fallback={<div className="route-pending" role="status" aria-label="লোড হচ্ছে" />}>
                  <Checkout />
                </Suspense>
              }
            />
            <Route
              path="contact"
              element={
                <Suspense fallback={<div className="route-pending" role="status" aria-label="লোড হচ্ছে" />}>
                  <Contact />
                </Suspense>
              }
            />
            <Route
              path="*"
              element={
                <div className="container empty">
                  <h1>পাতাটি খুঁজে পাওয়া যায়নি</h1>
                  <Link to="/">হোমে ফিরুন</Link>
                </div>
              }
            />
          </Route>
        </Routes>
      </CartProvider>
    </Router>
  </React.StrictMode>,
)
