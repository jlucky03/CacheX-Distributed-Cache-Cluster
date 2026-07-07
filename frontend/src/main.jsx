import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import Layout from "./Layout";
import OverviewPage from "./pages/OverviewPage";
import OperationsPage from "./pages/OperationsPage";
import MetricsPage from "./pages/MetricsPage";
import EventsPage from "./pages/EventsPage";
import "./index.css";
import "./App.css";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: "dashboard",
        element: <OverviewPage />,
      },
      {
        path: "operations",
        element: <OperationsPage />,
      },
      {
        path: "metrics",
        element: <MetricsPage />,
      },
      {
        path: "events",
        element: <EventsPage />,
      },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);