import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const rows = [
  { recorded_at: "2026-12-14T18:30:00Z", value: { hours: 7.5, asleepMin: 450, inBedMin: 500, deepMin: 90, remMin: 100, lightMin: 260, awakeMin: 50, nightPulse: 54, dayPulse: 62, end: "2026-12-15T02:50:00Z", source: "health_connect" } },
];
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/integrations/supabase/client", () => {
  const chain: Record<string, unknown> = {};
  for (const m of ["select", "eq", "gte", "order"]) chain[m] = () => chain;
  chain.limit = () => Promise.resolve({ data: rows, error: null });
  return { supabase: { from: () => chain } };
});

import MobileSleepPage from "./MobileSleepPage";

describe("sleep index page", () => {
  it("shows the index, its measured parts and advice for the latest night", async () => {
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><MobileSleepPage /></MemoryRouter></QueryClientProvider>);
    expect(await screen.findByTestId("sleep-band")).toHaveTextContent("A’lo · 7 s 30 d");
    expect(screen.getByText("Soatdan avtomatik olingan")).toBeInTheDocument();
    for (const part of ["Davomiylik", "Samaradorlik", "Uyqu fazalari", "Tungi tiklanish"]) expect(screen.getByText(part)).toBeInTheDocument();
    expect(screen.getByText("Uyqu ko‘rsatkichlari me’yorda. Shu tartibni saqlang.")).toBeInTheDocument();
  });
});
