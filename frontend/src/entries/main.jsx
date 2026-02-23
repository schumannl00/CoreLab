// src/main.jsx
import React, { Suspense} from 'react';
import  {ErrorBoundary}  from "react-error-boundary";
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../App';

// 1. Create the client outside the component tree
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 10,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary fallback={<div>Something went wrong. Please refresh.</div>}>
      <Suspense fallback={<div className="h-screen flex items-center justify-center">Loading...</div>}>
        <App />
      </Suspense>
      </ErrorBoundary>
    </QueryClientProvider>
  </React.StrictMode>
);