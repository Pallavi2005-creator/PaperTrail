import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import './index.css';
import { Layout } from './components/Layout';
import { ApiError } from './lib/api';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrderPage } from './pages/OrderPage';
import { OrdersPage } from './pages/OrdersPage';
import { TodayPage } from './pages/TodayPage';
import { TrackPage } from './pages/TrackPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry connection and server problems once. A 4xx answer will not change by asking again.
      retry: (failures, error) =>
        failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* Without transitions, so the search box, which is kept in the address, updates as you type. */}
      <BrowserRouter useTransitions={false}>
        <Routes>
          {/* For customers, so it has no links to the operations pages. */}
          <Route path="track" element={<TrackPage />} />
          <Route element={<Layout />}>
            <Route index element={<OrdersPage />} />
            <Route path="today" element={<TodayPage />} />
            <Route path="orders/:reference" element={<OrderPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
