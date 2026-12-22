import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "vitest-browser-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LotsSection } from "./LotsSection";
import * as api from "@/lib/api";
import type { Lot, Tache } from "@/lib/api";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof api>();
  return {
    ...actual,
    fetchLots: vi.fn(),
    fetchTaches: vi.fn(),
    creerLot: vi.fn(),
    modifierLot: vi.fn(),
    modifierTache: vi.fn(),
  };
});

const makeLot = (overrides: Partial<Lot> = {}): Lot => ({
  id: "lot-1",
  chantierId: "chantier-1",
  nom: "Carrelage",
  mode: "surface",
  unite: "m²",
  estimation: 12.5,
  reel: null,
  ordre: 0,
  ...overrides,
});

const tache: Tache = {
  id: "t1",
  lotId: "lot-1",
  libelle: "Poser la faïence",
  faite: false,
  faiteLe: null,
  ordre: 0,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.fetchTaches).mockResolvedValue([]);
});

function renderSection() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <LotsSection chantierId="chantier-1" />
    </QueryClientProvider>,
  );
}

const nomsAffiches = (container: HTMLElement) =>
  [...container.querySelectorAll("h3")].map((h) => h.textContent);

describe("LotsSection", () => {
  it("affiche le chargement puis les lots avec leurs tâches", async () => {
    let repondre!: (lots: Lot[]) => void;
    vi.mocked(api.fetchLots).mockReturnValue(
      new Promise((resolve) => {
        repondre = resolve;
      }),
    );
    vi.mocked(api.fetchTaches).mockResolvedValue([tache]);

    const screen = await renderSection();
    await expect.element(screen.getByText("Chargement…")).toBeVisible();

    repondre([makeLot()]);
    await expect
      .element(screen.getByRole("heading", { name: "Carrelage" }))
      .toBeVisible();
    await expect.element(screen.getByText("Poser la faïence")).toBeVisible();
  });

  it("affiche une erreur quand les lots ne se chargent pas", async () => {
    vi.mocked(api.fetchLots).mockRejectedValue(new Error("500"));
    const screen = await renderSection();
    await expect
      .element(screen.getByText("Impossible de charger les lots."))
      .toBeVisible();
  });

  it("affiche deux lots de même ordre dans un ordre stable", async () => {
    const a = makeLot({ id: "a", nom: "Peinture", ordre: 1 });
    const b = makeLot({ id: "b", nom: "Plomberie", ordre: 1 });
    vi.mocked(api.fetchLots).mockResolvedValue([b, a]);
    const screen = await renderSection();
    await expect
      .element(screen.getByRole("heading", { name: "Plomberie" }))
      .toBeVisible();
    expect(nomsAffiches(screen.container)).toEqual(["Peinture", "Plomberie"]);
  });

  it("crée un lot après le plus grand ordre et recharge la liste", async () => {
    const existant = makeLot({ ordre: 3 });
    const nouveau = makeLot({ id: "lot-2", nom: "Peinture", ordre: 4 });
    vi.mocked(api.fetchLots)
      .mockResolvedValueOnce([existant])
      .mockResolvedValue([existant, nouveau]);
    vi.mocked(api.creerLot).mockResolvedValue(nouveau);

    const screen = await renderSection();
    await expect
      .element(screen.getByRole("heading", { name: "Carrelage" }))
      .toBeVisible();
    await screen.getByRole("button", { name: /nouveau lot/i }).click();
    await screen.getByLabelText("Nom du lot").fill("Peinture");
    await screen.getByRole("button", { name: /créer le lot/i }).click();

    await expect
      .element(screen.getByRole("heading", { name: "Peinture" }))
      .toBeVisible();
    expect(api.creerLot).toHaveBeenCalledWith("chantier-1", {
      nom: "Peinture",
      mode: "temps",
      estimation: null,
      ordre: 4,
    });
  });

  it("garde l'édition d'un lot ouverte après un échec, la ferme au succès", async () => {
    vi.mocked(api.fetchLots)
      .mockResolvedValueOnce([makeLot()])
      .mockResolvedValue([makeLot({ nom: "Faïence" })]);
    vi.mocked(api.modifierLot)
      .mockRejectedValueOnce(new Error("422"))
      .mockResolvedValue(makeLot({ nom: "Faïence" }));

    const screen = await renderSection();
    await screen.getByRole("button", { name: /modifier le lot/i }).click();
    await screen.getByLabelText("Nom du lot").fill("Faïence");
    await screen.getByRole("button", { name: "Enregistrer" }).click();

    await expect.element(screen.getByRole("alert")).toBeVisible();
    await expect
      .element(screen.getByLabelText("Nom du lot"))
      .toHaveValue("Faïence");

    await screen.getByRole("button", { name: "Enregistrer" }).click();
    await expect
      .element(screen.getByRole("heading", { name: "Faïence" }))
      .toBeVisible();
    await expect
      .element(screen.getByLabelText("Nom du lot"))
      .not.toBeInTheDocument();
    expect(api.modifierLot).toHaveBeenCalledTimes(2);
  });

  it("garde l'édition d'une tâche ouverte après un échec, la ferme au succès", async () => {
    vi.mocked(api.fetchLots).mockResolvedValue([makeLot()]);
    vi.mocked(api.fetchTaches)
      .mockResolvedValueOnce([tache])
      .mockResolvedValue([{ ...tache, libelle: "Joints" }]);
    vi.mocked(api.modifierTache)
      .mockRejectedValueOnce(new Error("500"))
      .mockResolvedValue({ ...tache, libelle: "Joints" });

    const screen = await renderSection();
    await screen.getByRole("button", { name: /renommer/i }).click();
    const champ = screen.getByLabelText("Libellé de la tâche");
    const enregistrer = screen.getByRole("button", {
      name: /enregistrer le libellé/i,
    });
    await champ.fill("Joints");
    await enregistrer.click();

    await expect.element(screen.getByRole("alert")).toBeVisible();
    await expect.element(champ).toHaveValue("Joints");

    await enregistrer.click();
    await expect.element(screen.getByText("Joints")).toBeVisible();
    await expect.element(champ).not.toBeInTheDocument();
  });
});
